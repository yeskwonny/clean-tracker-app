-- Item catalog the onboarding AI picks from. Source of truth for the list: docs/catalog.md.
-- Shared reference data: signed-in users can read it, nobody can write it through the API.

create table public.catalog_items (
  id text primary key,
  name text not null,
  type text not null check (type in ('clean', 'wash', 'replace')),
  room_type text not null check (
    room_type in ('kitchen', 'bathroom', 'bedroom', 'living_room', 'laundry', 'whole_home', 'balcony')
  ),
  -- true = one copy per room of this type (each bathroom, each bedroom).
  per_room boolean not null default false,
  default_cycle_days integer not null check (default_cycle_days > 0),
  -- Survey answers that must ALL match, e.g. 'has:dishwasher', 'pets:any', 'pets:cat',
  -- 'space:living_room'. Empty = always applies.
  conditions text[] not null default array[]::text[],
  created_at timestamptz not null default now()
);

-- SQL-created tables don't get RLS automatically.
alter table public.catalog_items enable row level security;

-- New tables may or may not get default Data API grants depending on project age,
-- so set them explicitly: read-only for signed-in users and server code.
revoke all on table public.catalog_items from anon, authenticated;
grant select on table public.catalog_items to authenticated;
grant select on table public.catalog_items to service_role;

create policy "Signed-in users can read the catalog"
  on public.catalog_items
  for select
  to authenticated
  using (true);

-- Catalog rows. Upsert so a re-run updates names and cycles instead of failing.
-- Later catalog changes go in new migrations.
insert into public.catalog_items (id, name, type, room_type, per_room, default_cycle_days, conditions)
values
  ('kitchen_sponge', 'Replace the kitchen sponge', 'replace', 'kitchen', false, 14, array[]::text[]),
  ('sink_drain', 'Clean the sink drain', 'clean', 'kitchen', false, 14, array[]::text[]),
  ('microwave', 'Clean the microwave', 'clean', 'kitchen', false, 14, array[]::text[]),
  ('fridge_check', 'Toss old food from the fridge', 'clean', 'kitchen', false, 7, array[]::text[]),
  ('fridge_deep', 'Deep clean the fridge', 'clean', 'kitchen', false, 90, array[]::text[]),
  ('stovetop', 'Deep clean the stovetop', 'clean', 'kitchen', false, 14, array[]::text[]),
  ('oven', 'Clean the oven', 'clean', 'kitchen', false, 90, array[]::text[]),
  ('cutting_boards', 'Sanitize cutting boards', 'clean', 'kitchen', false, 14, array[]::text[]),
  ('kitchen_trash', 'Clean the trash can', 'clean', 'kitchen', false, 30, array[]::text[]),
  ('range_hood_filter', 'Clean the range hood filter', 'clean', 'kitchen', false, 30, array['has:range_hood']),
  ('kettle_descale', 'Descale the kettle', 'clean', 'kitchen', false, 30, array['has:kettle']),
  ('coffee_descale', 'Descale the coffee machine', 'clean', 'kitchen', false, 60, array['has:coffee_machine']),
  ('dishwasher_filter', 'Clean the dishwasher filter', 'clean', 'kitchen', false, 30, array['has:dishwasher']),
  ('pitcher_filter', 'Replace the water filter cartridge', 'replace', 'kitchen', false, 60, array['has:water_filter_pitcher']),
  ('fridge_filter', 'Replace the fridge water filter', 'replace', 'kitchen', false, 180, array['has:fridge_water_filter']),
  ('purifier_filter_water', 'Replace the water purifier filter', 'replace', 'kitchen', false, 180, array['has:water_purifier']),
  ('toilet', 'Clean the toilet', 'clean', 'bathroom', true, 7, array[]::text[]),
  ('shower_tub', 'Scrub the shower or tub', 'clean', 'bathroom', true, 14, array[]::text[]),
  ('shower_curtain', 'Wash the shower curtain or clean the glass', 'clean', 'bathroom', true, 30, array[]::text[]),
  ('bath_drain', 'Clear hair from the drain', 'clean', 'bathroom', true, 30, array[]::text[]),
  ('bath_mat', 'Wash the bath mat', 'wash', 'bathroom', true, 14, array[]::text[]),
  ('towels', 'Wash bath towels', 'wash', 'bathroom', true, 7, array[]::text[]),
  ('toothbrush', 'Replace your toothbrush', 'replace', 'bathroom', true, 90, array[]::text[]),
  ('grout_mold', 'Check grout and corners for mold', 'clean', 'bathroom', true, 90, array[]::text[]),
  ('bath_fan', 'Clean the exhaust fan', 'clean', 'bathroom', true, 90, array[]::text[]),
  ('shower_head', 'Descale the shower head', 'clean', 'bathroom', true, 90, array[]::text[]),
  ('pillowcases', 'Wash pillowcases', 'wash', 'bedroom', true, 7, array[]::text[]),
  ('sheets', 'Wash bed sheets', 'wash', 'bedroom', true, 14, array[]::text[]),
  ('mattress_protector', 'Wash the mattress protector', 'wash', 'bedroom', true, 60, array[]::text[]),
  ('duvet', 'Wash the duvet or comforter', 'wash', 'bedroom', true, 90, array[]::text[]),
  ('mattress_vacuum', 'Vacuum the mattress', 'clean', 'bedroom', true, 90, array[]::text[]),
  ('pillows_wash', 'Wash pillows', 'wash', 'bedroom', true, 180, array[]::text[]),
  ('mattress_rotate', 'Rotate the mattress', 'clean', 'bedroom', true, 180, array[]::text[]),
  ('pillows_replace', 'Replace pillows', 'replace', 'bedroom', true, 730, array[]::text[]),
  ('sofa_vacuum', 'Vacuum the sofa', 'clean', 'living_room', false, 14, array['space:living_room']),
  ('throw_blanket', 'Wash the throw blanket', 'wash', 'living_room', false, 30, array['space:living_room']),
  ('cushion_covers', 'Wash cushion covers', 'wash', 'living_room', false, 60, array['space:living_room']),
  ('curtains', 'Wash the curtains', 'wash', 'living_room', false, 180, array['space:living_room']),
  ('washer_drum', 'Run a washer cleaning cycle', 'clean', 'laundry', false, 30, array['has:washing_machine']),
  ('washer_seal', 'Wipe the washer door seal and drawer', 'clean', 'laundry', false, 30, array['has:washing_machine']),
  ('dryer_vent', 'Clean the dryer vent', 'clean', 'laundry', false, 180, array['has:dryer']),
  ('mop_floors', 'Mop the floors', 'clean', 'whole_home', false, 7, array[]::text[]),
  ('dust_surfaces', 'Dust shelves and electronics', 'clean', 'whole_home', false, 14, array[]::text[]),
  ('doormat', 'Wash the doormat', 'wash', 'whole_home', false, 30, array[]::text[]),
  ('windows', 'Clean the windows', 'clean', 'whole_home', false, 90, array[]::text[]),
  ('smoke_alarm_test', 'Test the smoke alarm', 'clean', 'whole_home', false, 30, array[]::text[]),
  ('smoke_alarm_battery', 'Replace the smoke alarm battery', 'replace', 'whole_home', false, 365, array[]::text[]),
  ('ac_filter', 'Clean the air conditioner filter', 'clean', 'whole_home', false, 30, array['has:air_conditioner']),
  ('air_prefilter', 'Clean the air purifier pre-filter', 'clean', 'whole_home', false, 14, array['has:air_purifier']),
  ('air_filter', 'Replace the air purifier filter', 'replace', 'whole_home', false, 180, array['has:air_purifier']),
  ('humidifier_tank', 'Clean the humidifier tank', 'clean', 'whole_home', false, 7, array['has:humidifier']),
  ('dehumidifier_filter', 'Clean the dehumidifier filter', 'clean', 'whole_home', false, 30, array['has:dehumidifier']),
  ('robot_brushes', 'Clean the robot vacuum brushes', 'clean', 'whole_home', false, 14, array['has:robot_vacuum']),
  ('robot_filter', 'Replace the robot vacuum filter', 'replace', 'whole_home', false, 90, array['has:robot_vacuum']),
  ('balcony_sweep', 'Sweep the balcony and wipe the railing', 'clean', 'balcony', false, 30, array['space:balcony']),
  ('pet_bed', 'Wash the pet bed', 'wash', 'whole_home', false, 14, array['pets:any']),
  ('pet_toys', 'Wash pet toys', 'wash', 'whole_home', false, 30, array['pets:any']),
  ('litter_full', 'Fully change the cat litter', 'replace', 'whole_home', false, 14, array['pets:cat'])
on conflict (id) do update set
  name = excluded.name,
  type = excluded.type,
  room_type = excluded.room_type,
  per_room = excluded.per_room,
  default_cycle_days = excluded.default_cycle_days,
  conditions = excluded.conditions;
