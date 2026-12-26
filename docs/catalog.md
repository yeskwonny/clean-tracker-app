# Onboarding survey and item catalog (draft)

Draft for review. Once approved, the catalog becomes seed data for the `catalog_items` table and the survey becomes the onboarding screen.

How it fits together:
1. The user answers the survey with taps (no typing).
2. Items whose `conditions` match the answers become candidates.
3. The AI (Edge Function) picks from those candidates only, adjusts `cycleDays`, and writes a one-line `reason`. The function then assigns the rooms.
4. The user reviews, edits, and saves.

---

## Survey (8 questions)

Each answer has a key that catalog `conditions` refer to.

| # | Question (UI copy) | Input | Answer key | Values |
| --- | --- | --- | --- | --- |
| 1 | How many bedrooms? | Stepper 0 to 6 | `bedrooms` | number (0 = studio) |
| 2 | How many bathrooms? | Stepper 1 to 4 | `bathrooms` | number |
| 3 | Which other spaces do you have? | Chips, multi | `spaces` | `living_room`, `laundry`, `balcony` |
| 4 | How many people live here? | Single choice | `household` | `1`, `2`, `3-4`, `5+` |
| 5 | Any pets? | Chips, multi | `pets` | `none`, `dog`, `cat`, `other` |
| 6 | What do you have at home? | Chips, multi | `has` | see list below |
| 7 | Does anyone have allergies or asthma? | Yes / No | `allergies` | boolean |
| 8 | How often do you cook at home? | Single choice | `cooking` | `rarely`, `sometimes`, `most_days` |

Kitchen and "whole home" are always included, so they are not asked.

**Question 6 chips (`has`):** `water_filter_pitcher`, `fridge_water_filter`, `water_purifier`, `dishwasher`, `range_hood`, `kettle`, `coffee_machine`, `washing_machine`, `dryer`, `air_conditioner`, `air_purifier`, `humidifier`, `dehumidifier`, `robot_vacuum`.

That's 14 chips. If it feels long on screen, split into two groups: "Kitchen" and "Around the home".

---

## Catalog (58 items)

Columns:
- `id`: stable slug, used by the AI output.
- `type`: `clean`, `wash`, or `replace`.
- `days`: default cycle in days.
- `per_room`: yes = one copy for each room of that type (e.g. each bathroom).
- `conditions`: when the item applies. Empty = always. `has:x` = chip selected in Q6, `pets:any` = any pet, `pets:cat` = cat selected, `space:x` = selected in Q3.

### Kitchen (16)

| id | Name | type | days | conditions |
| --- | --- | --- | --- | --- |
| kitchen_sponge | Replace the kitchen sponge | replace | 14 | |
| sink_drain | Clean the sink drain | clean | 14 | |
| microwave | Clean the microwave | clean | 14 | |
| fridge_check | Toss old food from the fridge | clean | 7 | |
| fridge_deep | Deep clean the fridge | clean | 90 | |
| stovetop | Deep clean the stovetop | clean | 14 | |
| oven | Clean the oven | clean | 90 | |
| cutting_boards | Sanitize cutting boards | clean | 14 | |
| kitchen_trash | Clean the trash can | clean | 30 | |
| range_hood_filter | Clean the range hood filter | clean | 30 | has:range_hood |
| kettle_descale | Descale the kettle | clean | 30 | has:kettle |
| coffee_descale | Descale the coffee machine | clean | 60 | has:coffee_machine |
| dishwasher_filter | Clean the dishwasher filter | clean | 30 | has:dishwasher |
| pitcher_filter | Replace the water filter cartridge | replace | 60 | has:water_filter_pitcher |
| fridge_filter | Replace the fridge water filter | replace | 180 | has:fridge_water_filter |
| purifier_filter_water | Replace the water purifier filter | replace | 180 | has:water_purifier |

### Bathroom (10, per bathroom)

| id | Name | type | days | conditions |
| --- | --- | --- | --- | --- |
| toilet | Clean the toilet | clean | 7 | |
| shower_tub | Scrub the shower or tub | clean | 14 | |
| shower_curtain | Wash the shower curtain or clean the glass | clean | 30 | |
| bath_drain | Clear hair from the drain | clean | 30 | |
| bath_mat | Wash the bath mat | wash | 14 | |
| towels | Wash bath towels | wash | 7 | |
| toothbrush | Replace your toothbrush | replace | 90 | |
| grout_mold | Check grout and corners for mold | clean | 90 | |
| bath_fan | Clean the exhaust fan | clean | 90 | |
| shower_head | Descale the shower head | clean | 90 | |

### Bedroom (8, per bedroom; studio counts as one)

| id | Name | type | days | conditions |
| --- | --- | --- | --- | --- |
| pillowcases | Wash pillowcases | wash | 7 | |
| sheets | Wash bed sheets | wash | 14 | |
| mattress_protector | Wash the mattress protector | wash | 60 | |
| duvet | Wash the duvet or comforter | wash | 90 | |
| mattress_vacuum | Vacuum the mattress | clean | 90 | |
| pillows_wash | Wash pillows | wash | 180 | |
| mattress_rotate | Rotate the mattress | clean | 180 | |
| pillows_replace | Replace pillows | replace | 730 | |

### Living room (4, if `space:living_room`)

| id | Name | type | days | conditions |
| --- | --- | --- | --- | --- |
| sofa_vacuum | Vacuum the sofa | clean | 14 | |
| throw_blanket | Wash the throw blanket | wash | 30 | |
| cushion_covers | Wash cushion covers | wash | 60 | |
| curtains | Wash the curtains | wash | 180 | |

### Laundry (3, in the laundry room if `space:laundry`, otherwise Whole home)

| id | Name | type | days | conditions |
| --- | --- | --- | --- | --- |
| washer_drum | Run a washer cleaning cycle | clean | 30 | has:washing_machine |
| washer_seal | Wipe the washer door seal and drawer | clean | 30 | has:washing_machine |
| dryer_vent | Clean the dryer vent | clean | 180 | has:dryer |

### Whole home (13, shown as its own "Whole home" tile on the map)

| id | Name | type | days | conditions |
| --- | --- | --- | --- | --- |
| mop_floors | Mop the floors | clean | 7 | |
| dust_surfaces | Dust shelves and electronics | clean | 14 | |
| doormat | Wash the doormat | wash | 30 | |
| windows | Clean the windows | clean | 90 | |
| smoke_alarm_test | Test the smoke alarm | clean | 30 | |
| smoke_alarm_battery | Replace the smoke alarm battery | replace | 365 | |
| ac_filter | Clean the air conditioner filter | clean | 30 | has:air_conditioner |
| air_prefilter | Clean the air purifier pre-filter | clean | 14 | has:air_purifier |
| air_filter | Replace the air purifier filter | replace | 180 | has:air_purifier |
| humidifier_tank | Clean the humidifier tank | clean | 7 | has:humidifier |
| dehumidifier_filter | Clean the dehumidifier filter | clean | 30 | has:dehumidifier |
| robot_brushes | Clean the robot vacuum brushes | clean | 14 | has:robot_vacuum |
| robot_filter | Replace the robot vacuum filter | replace | 90 | has:robot_vacuum |

### Balcony (1, if `space:balcony`)

| id | Name | type | days | conditions |
| --- | --- | --- | --- | --- |
| balcony_sweep | Sweep the balcony and wipe the railing | clean | 30 | |

### Pets (3, in Whole home)

| id | Name | type | days | conditions |
| --- | --- | --- | --- | --- |
| pet_bed | Wash the pet bed | wash | 14 | pets:any |
| pet_toys | Wash pet toys | wash | 30 | pets:any |
| litter_full | Fully change the cat litter | replace | 14 | pets:cat |

---

## Rules for the AI

The AI may only:
- **Pick** items whose conditions match. It must not invent items.
- **Adjust** `cycleDays` within half to double the default (e.g. 14 → 7 to 28).
- **Write** a `reason` in English, one short line, shown on the review screen.

Rooms are assigned in code, not by the AI, and per-room items get one copy per room. Whole-home items always go to the "Whole home" tile; laundry items go to the laundry room, or to "Whole home" if there is none. Pet items go to "Whole home" too.

Suggested adjustments (the AI applies these, the numbers are guidance):

| Answer | Effect |
| --- | --- |
| Pets: dog or cat | Bedding, sofa, floors, air purifier: shorter (about ×0.5 to 0.7) |
| Allergies: yes | Bedding, dust, air filters, AC filter: shorter |
| Household 3-4 or 5+ | Bathroom, kitchen, floors, towels: shorter |
| Household 1 | Kitchen and bathroom: a little longer |
| Cooking: most_days | Range hood, stovetop, sink drain, sponge: shorter |
| Cooking: rarely | Oven, range hood, stovetop: longer, or skip oven |

Output of the `pick-items` function (the AI itself returns only `catalogId`, `cycleDays` and `reason`, locked to a JSON schema):

```json
[
  { "catalogId": "sheets", "roomId": "<rooms.id>", "name": "Wash bed sheets", "cycleDays": 7, "reason": "Dog hair collects on sheets, so wash them weekly." }
]
```

---

## Decisions

- **AI picks from the catalog only (2026-12-25).** It never adds items of its own. If something common is missing, add it to the catalog instead.
- **"Whole home" tile.** The map always has a "Whole home" tile for items that don't belong to one room (floors, smoke alarm, air purifier, robot vacuum).
- **Washer items without a laundry room** go to "Whole home", since where the washer sits differs from home to home.
- **No seasons in v1.** Items run all year. If out-of-season reminders annoy people, add a "pause this item" option later instead of month rules.
- **No very short chores.** Things people do every few days anyway (dish towels, pet bowls) are left out. The app is for chores that are easy to forget.
