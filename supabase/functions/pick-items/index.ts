// POST /functions/v1/pick-items: suggests items for the signed-in user's home.
// Reads their survey and rooms, asks Claude to pick from the catalog, and returns
// { items: [{ catalogId, roomId, name, cycleDays, reason }] }. Saves nothing: the user
// reviews the list first and the app writes user_items.
//
// Errors are { error: code }: not_onboarded (409), daily_limit (429), pick_failed (502),
// server_error (500). withSupabase answers 401 for callers who aren't signed in.
import Anthropic from '@anthropic-ai/sdk';
import { withSupabase } from '@supabase/server';

import {
  buildOutputSchema,
  buildUserPrompt,
  findCandidates,
  parseSurvey,
  SYSTEM_PROMPT,
  toPickedItems,
  type CatalogItem,
  type Room,
} from '../_shared/pick.ts';

const fail = (error: string, status: number) => Response.json({ error }, { status });

export default {
  // ctx.supabase acts as the caller, so RLS limits every query to their own rows.
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return fail('method_not_allowed', 405);
    const userId = ctx.userClaims?.id;
    if (!userId) return fail('not_signed_in', 401);

    const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
    if (!apiKey) {
      console.error('ANTHROPIC_API_KEY is not set');
      return fail('server_error', 500);
    }

    const [profile, roomRows, catalogRows] = await Promise.all([
      ctx.supabase.from('profiles').select('survey, onboarded_at').eq('user_id', userId).maybeSingle(),
      ctx.supabase.from('rooms').select('id, type').eq('user_id', userId).order('sort_order'),
      ctx.supabase
        .from('catalog_items')
        .select('id, name, type, room_type, per_room, default_cycle_days, conditions')
        .order('id'),
    ]);
    const loadError = profile.error ?? roomRows.error ?? catalogRows.error;
    if (loadError) {
      console.error('Loading failed', loadError.code, loadError.message);
      return fail('server_error', 500);
    }

    const rooms = (roomRows.data ?? []) as Room[];
    if (!profile.data?.onboarded_at || rooms.length === 0) return fail('not_onboarded', 409);

    const catalog = (catalogRows.data ?? []) as CatalogItem[];
    const survey = parseSurvey(profile.data.survey);
    const candidates = findCandidates(catalog, survey, rooms);
    if (candidates.length === 0) {
      console.error('No candidates, is the catalog empty?');
      return fail('server_error', 500);
    }

    // Last step before the paid call, so earlier failures don't use up a pick.
    const claim = await ctx.supabase.rpc('claim_pick_run');
    if (claim.error) {
      console.error('Claiming a run failed', claim.error.code, claim.error.message);
      return fail('server_error', 500);
    }
    const runId = claim.data as number | null;
    if (runId === null) return fail('daily_limit', 429);

    try {
      const anthropic = new Anthropic({ apiKey, timeout: 60_000, maxRetries: 1 });
      const message = await anthropic.messages.create(
        {
          model: 'claude-haiku-5-5',
          // Covers thinking plus a full list.
          max_tokens: 16_000,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: buildUserPrompt(candidates, survey) }],
          output_config: {
            effort: 'low',
            format: { type: 'json_schema', schema: buildOutputSchema(catalog) },
          },
        },
        // Covers both tries and the wait between them, so we answer before the platform's
        // 150s limit cuts the request off.
        { signal: AbortSignal.timeout(130_000) },
      );
      // Token counts only, to keep an eye on cost.
      console.log('Claude usage', message.usage.input_tokens, message.usage.output_tokens);
      // Anything else (max_tokens, refusal...) can carry cut-off JSON.
      if (message.stop_reason !== 'end_turn') {
        console.error('Claude stopped early', message.stop_reason);
        return fail('pick_failed', 502);
      }

      // Thinking blocks can come first, so find the text by type.
      const text = message.content.find((block) => block.type === 'text')?.text ?? '';
      const items = toPickedItems(JSON.parse(text), candidates, rooms);
      if (items.length === 0) {
        console.error('Claude returned no usable items');
        return fail('pick_failed', 502);
      }
      return Response.json({ items });
    } catch (e) {
      if (e instanceof Anthropic.APIError) {
        console.error('Claude API error', e.status, e.message);
        // An error status means nothing was billed, so give the pick back. Timeouts have no
        // status and may have been billed. Needs the admin client: users can't delete runs,
        // or they could reset their own limit.
        if (e.status !== undefined) {
          const refund = await ctx.supabaseAdmin.from('pick_runs').delete().eq('id', runId);
          if (refund.error) console.error('Giving the pick back failed', refund.error.message);
        }
      } else {
        console.error('Picking failed', e);
      }
      return fail('pick_failed', 502);
    }
  }),
};
