// Pure logic for picking items: which catalog items fit a home, what to ask Claude, and
// how to turn its answer into safe rows. No Deno or npm imports, so Node can test it.
// Rules come from docs/catalog.md.

export type CatalogItem = {
  id: string;
  name: string;
  type: string;
  room_type: string;
  per_room: boolean;
  default_cycle_days: number;
  conditions: string[];
};

export type Room = { id: string; type: string };

export type PickedItem = {
  catalogId: string;
  roomId: string;
  name: string;
  cycleDays: number;
  reason: string;
};

export type Survey = {
  spaces: string[];
  household: string | null;
  pets: string[];
  has: string[];
  allergies: boolean | null;
  cooking: string | null;
};

const SPACES = ['living_room', 'laundry', 'balcony'];
const HOUSEHOLDS = ['1', '2', '3-4', '5+'];
const PETS = ['dog', 'cat', 'other'];
const COOKING = ['rarely', 'sometimes', 'most_days'];
const APPLIANCES = [
  'water_filter_pitcher',
  'fridge_water_filter',
  'water_purifier',
  'dishwasher',
  'range_hood',
  'kettle',
  'coffee_machine',
  'washing_machine',
  'dryer',
  'air_conditioner',
  'air_purifier',
  'humidifier',
  'dehumidifier',
  'robot_vacuum',
];

const MAX_REASON = 120;

// Users can write anything into their own profiles.survey, so only known values get
// through to the prompt. "none" is dropped, which leaves pets empty for "No pets".
export function parseSurvey(raw: unknown): Survey {
  const s = isRecord(raw) ? raw : {};
  const list = (value: unknown, allowed: string[]) =>
    Array.isArray(value) ? allowed.filter((a) => value.includes(a)) : [];
  const one = (value: unknown, allowed: string[]) => allowed.find((a) => a === value) ?? null;
  return {
    spaces: list(s.spaces, SPACES),
    household: one(s.household, HOUSEHOLDS),
    pets: list(s.pets, PETS),
    has: list(s.has, APPLIANCES),
    allergies: typeof s.allergies === 'boolean' ? s.allergies : null,
    cooking: one(s.cooking, COOKING),
  };
}

function matches(condition: string, survey: Survey): boolean {
  const [kind, value] = condition.split(':');
  if (kind === 'has') return survey.has.includes(value);
  if (kind === 'space') return survey.spaces.includes(value);
  if (kind === 'pets') return value === 'any' ? survey.pets.length > 0 : survey.pets.includes(value);
  // Unknown condition: leave the item out rather than show something that may not apply.
  return false;
}

function roomsFor(item: CatalogItem, rooms: Room[]): Room[] {
  let found = rooms.filter((r) => r.type === item.room_type);
  // No laundry room: the washer lives somewhere else, so its items go to Whole home.
  if (found.length === 0 && item.room_type === 'laundry') {
    found = rooms.filter((r) => r.type === 'whole_home');
  }
  return item.per_room ? found : found.slice(0, 1);
}

// Items whose conditions all match and that have a room to go in.
export function findCandidates(catalog: CatalogItem[], survey: Survey, rooms: Room[]): CatalogItem[] {
  return catalog.filter(
    (item) => item.conditions.every((c) => matches(c, survey)) && roomsFor(item, rooms).length > 0,
  );
}

export const SYSTEM_PROMPT = `You set up a cleaning and replacement schedule for someone's home.

You get survey answers and a list of candidate items with default cycles in days. Return the items this home should track.

Picking:
- Use only ids from the candidate list, each at most once.
- Include every candidate unless the survey makes it pointless, such as the oven when they rarely cook.

cycleDays, a whole number between half and double the default. Check every item against each rule below and apply all that match. Keep the default only when none match:
- Dog or cat: about 0.5 to 0.7 of the default for bedding, sofa, throw blanket, cushion covers, floors and air purifier.
- Allergies: shorter for bedding, dusting, air filters and the air conditioner filter.
- Household of 3-4 or 5+: shorter for bathroom, kitchen, floors and towels.
- Household of 1: a little longer for kitchen and bathroom.
- Cooks most days: shorter for range hood, stovetop, sink drain and sponge.
- Rarely cooks: longer for oven, range hood and stovetop.
Bedding means pillowcases, sheets, duvet and mattress protector.

reason, shown to the user under the item:
- One short plain English sentence of at most 12 words.
- If you changed the cycle, name the answer that caused it. Otherwise say why the chore matters.
- The survey is all you know about this home. Do not guess habits, such as where a pet sleeps or what anyone does. "Cat hair builds up on the sofa" is fine, "Your cat naps on the sofa" is a guess.`;

export function buildUserPrompt(candidates: CatalogItem[], survey: Survey): string {
  return JSON.stringify({
    survey,
    candidates: candidates.map((c) => ({
      id: c.id,
      name: c.name,
      room: c.room_type,
      defaultCycleDays: c.default_cycle_days,
    })),
  });
}

// The enum is the whole catalog, not this user's candidates, so the schema is the same on
// every request and the API can reuse its compiled copy. toPickedItems drops non-candidates.
export function buildOutputSchema(catalog: CatalogItem[]) {
  return {
    type: 'object',
    properties: {
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            catalogId: { type: 'string', enum: catalog.map((c) => c.id).sort() },
            cycleDays: { type: 'integer' },
            reason: { type: 'string' },
          },
          required: ['catalogId', 'cycleDays', 'reason'],
          additionalProperties: false,
        },
      },
    },
    required: ['items'],
    additionalProperties: false,
  };
}

export function clampCycle(days: number, defaultDays: number): number {
  const min = Math.ceil(defaultDays / 2);
  return Math.min(defaultDays * 2, Math.max(min, Math.round(days)));
}

// Checks Claude's answer against the candidates and adds the rooms. Rooms are assigned here,
// not by Claude, because the catalog already decides them. Per-room items get one row per room.
export function toPickedItems(output: unknown, candidates: CatalogItem[], rooms: Room[]): PickedItem[] {
  if (!isRecord(output) || !Array.isArray(output.items)) return [];
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const picked: PickedItem[] = [];
  for (const entry of output.items) {
    if (!isRecord(entry) || typeof entry.catalogId !== 'string') continue;
    const item = byId.get(entry.catalogId);
    if (!item) continue;
    // Later repeats of the same id are ignored.
    byId.delete(item.id);
    const cycleDays =
      typeof entry.cycleDays === 'number' && Number.isFinite(entry.cycleDays)
        ? clampCycle(entry.cycleDays, item.default_cycle_days)
        : item.default_cycle_days;
    const reason = typeof entry.reason === 'string' ? tidyReason(entry.reason) : '';
    for (const room of roomsFor(item, rooms)) {
      picked.push({ catalogId: item.id, roomId: room.id, name: item.name, cycleDays, reason });
    }
  }
  return picked;
}

function tidyReason(reason: string): string {
  const line = reason.replace(/\s+/g, ' ').trim();
  // Count whole characters: cutting an emoji in half makes text Postgres rejects.
  const chars = Array.from(line);
  if (chars.length <= MAX_REASON) return line;
  return `${chars.slice(0, MAX_REASON - 3).join('').trimEnd()}...`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
