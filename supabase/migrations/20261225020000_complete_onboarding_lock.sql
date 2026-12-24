-- complete_onboarding: lock the profile row before checking onboarded_at, so two calls at
-- once (a double tap, two devices) can't both pass the check and create rooms twice.
-- The second call waits for the first to commit, then sees onboarded_at and stops.
create or replace function public.complete_onboarding(p_survey jsonb, p_timezone text, p_rooms jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_onboarded_at timestamptz;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rooms) <> 'array' or jsonb_array_length(p_rooms) = 0 then
    raise exception 'p_rooms must be a non-empty array' using errcode = '22023';
  end if;

  -- Make sure the row exists, then lock it for the rest of the transaction.
  insert into public.profiles (user_id) values (v_user) on conflict (user_id) do nothing;
  select onboarded_at into v_onboarded_at
  from public.profiles
  where user_id = v_user
  for update;

  if v_onboarded_at is not null then
    raise exception 'Already onboarded' using errcode = 'P0001';
  end if;

  update public.profiles
  set survey = p_survey,
      timezone = coalesce(nullif(p_timezone, ''), 'UTC'),
      onboarded_at = now()
  where user_id = v_user;

  insert into public.rooms (user_id, type, label, sort_order)
  select v_user, r.type, r.label, r.sort_order
  from jsonb_to_recordset(p_rooms) as r (type text, label text, sort_order integer);
end;
$$;

-- create or replace keeps existing grants, but restate them so this file stands alone.
revoke all on function public.complete_onboarding(jsonb, text, jsonb) from public, anon;
grant execute on function public.complete_onboarding(jsonb, text, jsonb) to authenticated;
