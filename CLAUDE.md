@AGENTS.md

# clean-tracker-app

An app that reminds you when cleaning and replacement chores are due. AI runs a short survey about your home, builds a to-do list with default intervals, and sends a reminder when you fall behind. The full plan and the reasons behind decisions are in `docs/plan.md`.

## Stack
- App: Expo (expo-router, TypeScript, Reanimated). Routes live in `src/app/`.
- Backend: Supabase (Postgres, Auth, Edge Functions). Connected; Auth is in use, no tables yet.
- AI: call the Claude API only from an Edge Function. Never put the API key in app code or the bundle.
- Notifications: phase 1 is local notifications with expo-notifications, phase 2 is server push.

## Rules
- All UI copy, notifications, the dust bunny's voice, and the item names and reasons the AI writes are in English. (The Korean example copy in `docs/plan.md` is for meaning only.)
- The AI picks only from items in `catalog_items`. Never let it invent items. Its output is locked to a JSON schema.
- Every new Supabase table gets Row Level Security policies in the same change. No exceptions.

## Design
- Cozy storybook house: warm cream background, brick roof, soft muted colors, rounded cards, Nunito font, generous spacing.
- Green means done, selected, or the main button. Brick red is only for overdue counts and removing.
- Home is a "map of your home" (a room layout), not a to-do list.
- The house is a cutaway: each room has a floor and simple furniture. Overdue rooms are bright, with one dust bunny (bigger when more is overdue) and a number badge. Clean rooms are quieter, with a check.
- Rooms never change position. With many rooms the house grows taller and scrolls; the roof shrinks to a bar with the overdue room count and a "Next room" button.
- Completing happens inline in the row, no separate page: the dust bunny shrinks and sparkles (about 0.3s), then a check, then a bottom toast with Undo.

## Dust bunny voice
- Character: "a cute uninvited guest trying to quietly move in."
- Use the voice only in onboarding and notifications. At most one line per screen.
