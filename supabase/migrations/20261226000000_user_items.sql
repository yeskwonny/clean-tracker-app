-- user_items: the chores a user tracks, one row per item per room.
-- pick_runs: counts AI item picks per user, so one account can't run up the Claude bill.

-- Target for the composite foreign key below.
alter table public.rooms add constraint rooms_id_user_id_key unique (id, user_id);

-- user_items ---------------------------------------------------------------

create table public.user_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  room_id uuid not null,
  -- No cascade: catalog items in use can't be deleted, retire them instead (docs/catalog.md).
  catalog_id text not null references public.catalog_items (id),
  -- Copied from the catalog so the user can rename their own copy.
  name text not null check (char_length(name) between 1 and 80),
  cycle_days integer not null check (cycle_days between 1 and 3650),
  -- The AI's one-line explanation for the cycle.
  reason text check (char_length(reason) <= 200),
  -- Null until the first time it's done.
  last_done_at timestamptz,
  next_due_at timestamptz not null,
  snoozed_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Includes user_id because foreign key checks skip RLS: a plain room_id reference would
  -- accept another user's room.
  constraint user_items_room_fkey foreign key (room_id, user_id)
    references public.rooms (id, user_id) on delete cascade,
  -- Saving the review screen twice can't create duplicates.
  constraint user_items_room_catalog_key unique (room_id, catalog_id)
);

create index user_items_user_id_next_due_at_idx on public.user_items (user_id, next_due_at);

alter table public.user_items enable row level security;

revoke all on table public.user_items from anon, authenticated;
grant select, insert, update, delete on table public.user_items to authenticated;
grant select, insert, update, delete on table public.user_items to service_role;

create policy "Users can read their own items"
  on public.user_items for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own items"
  on public.user_items for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own items"
  on public.user_items for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own items"
  on public.user_items for delete to authenticated
  using ((select auth.uid()) = user_id);

create trigger user_items_set_updated_at
  before update on public.user_items
  for each row execute function public.set_updated_at();

-- pick_runs ------------------------------------------------------------------

create table public.pick_runs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index pick_runs_user_id_created_at_idx on public.pick_runs (user_id, created_at);

alter table public.pick_runs enable row level security;

-- Read-only for users: being able to insert or delete rows would let them reset the limit.
-- Rows are written only by claim_pick_run below.
revoke all on table public.pick_runs from anon, authenticated;
grant select on table public.pick_runs to authenticated;
grant select, insert, update, delete on table public.pick_runs to service_role;

create policy "Users can read their own pick runs"
  on public.pick_runs for select to authenticated
  using ((select auth.uid()) = user_id);

-- Uses up one of the caller's 5 picks per 24 hours. Returns the run's id, or null when none
-- are left. The Edge Function deletes the run again if Claude rejects the request.
-- Security definer because users can't write pick_runs themselves. It takes no arguments
-- and only touches the caller's rows, so calling it directly just costs them a pick.
create function public.claim_pick_run()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_run bigint;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  -- One claim at a time per user, so parallel calls can't all pass the count.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('claim_pick_run:' || v_user::text, 0)
  );

  -- Expired rows no longer count, so drop them and keep the table small.
  delete from public.pick_runs
  where user_id = v_user and created_at <= now() - interval '24 hours';

  if (select count(*) from public.pick_runs where user_id = v_user) >= 5 then
    return null;
  end if;

  insert into public.pick_runs (user_id) values (v_user) returning id into v_run;
  return v_run;
end;
$$;

revoke all on function public.claim_pick_run() from public, anon;
grant execute on function public.claim_pick_run() to authenticated;
