-- Per-user data: profile (survey answers + reminder settings) and the rooms on the home map.
-- Users can only see and change their own rows.

-- Shared trigger function: keeps updated_at current on every update.
-- Empty search_path so it can't be hijacked by objects in other schemas.
create function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- profiles ---------------------------------------------------------------

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  -- Onboarding answers, keys from docs/catalog.md: bedrooms, bathrooms, spaces, household,
  -- pets, has, allergies, cooking.
  survey jsonb not null default '{}'::jsonb check (jsonb_typeof(survey) = 'object'),
  -- IANA name, e.g. 'Asia/Seoul'. Used to schedule reminders in the user's local time.
  timezone text not null default 'UTC',
  reminder_time time not null default '09:00',
  dust_bunny_voice boolean not null default true,
  -- Null until the survey is finished; the app routes to onboarding while it's null.
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- New tables aren't always exposed to the Data API, so grant explicitly.
-- No delete: the row goes away with the auth user (on delete cascade).
revoke all on table public.profiles from anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- rooms ------------------------------------------------------------------

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (
    type in ('kitchen', 'bathroom', 'bedroom', 'living_room', 'laundry', 'balcony', 'whole_home')
  ),
  label text not null check (char_length(label) between 1 and 40),
  -- Position on the home map, lowest first.
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index rooms_user_id_sort_order_idx on public.rooms (user_id, sort_order);

alter table public.rooms enable row level security;

revoke all on table public.rooms from anon, authenticated;
grant select, insert, update, delete on table public.rooms to authenticated;
grant select, insert, update, delete on table public.rooms to service_role;

create policy "Users can read their own rooms"
  on public.rooms for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own rooms"
  on public.rooms for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own rooms"
  on public.rooms for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own rooms"
  on public.rooms for delete to authenticated
  using ((select auth.uid()) = user_id);

create trigger rooms_set_updated_at
  before update on public.rooms
  for each row execute function public.set_updated_at();

-- complete_onboarding ------------------------------------------------------

-- Saves the survey and creates the rooms in one transaction, so a failure can't leave a
-- user marked as onboarded with no rooms. Runs as the caller (security invoker), so the
-- RLS policies above still apply. Refuses to run twice, so it can never wipe a home that
-- already has rooms (and, later, items).
create function public.complete_onboarding(p_survey jsonb, p_timezone text, p_rooms jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rooms) <> 'array' or jsonb_array_length(p_rooms) = 0 then
    raise exception 'p_rooms must be a non-empty array' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.profiles where user_id = v_user and onboarded_at is not null
  ) then
    raise exception 'Already onboarded' using errcode = 'P0001';
  end if;

  insert into public.profiles (user_id, survey, timezone, onboarded_at)
  values (v_user, p_survey, coalesce(nullif(p_timezone, ''), 'UTC'), now())
  on conflict (user_id) do update
    set survey = excluded.survey,
        timezone = excluded.timezone,
        onboarded_at = excluded.onboarded_at;

  insert into public.rooms (user_id, type, label, sort_order)
  select v_user, r.type, r.label, r.sort_order
  from jsonb_to_recordset(p_rooms) as r (type text, label text, sort_order integer);
end;
$$;

revoke all on function public.complete_onboarding(jsonb, text, jsonb) from public, anon;
grant execute on function public.complete_onboarding(jsonb, text, jsonb) to authenticated;
