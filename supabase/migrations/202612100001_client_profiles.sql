create table public.client_account_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  title text check (title in ('Mr', 'Ms', 'Mrs', 'Mx', 'Dr', 'Prof')),
  gender text check (gender in ('male', 'female', 'prefer_not_to_say')),
  mobile_phone text check (mobile_phone ~ '^\+?[0-9]{7,15}$'),
  alternate_phone text check (alternate_phone ~ '^\+?[0-9]{7,15}$'),
  address_line_1 text check (char_length(address_line_1) <= 120),
  address_line_2 text check (char_length(address_line_2) <= 120),
  city text check (char_length(city) <= 100),
  province text check (char_length(province) <= 100),
  postal_code text check (char_length(postal_code) <= 16),
  birthday_month smallint,
  birthday_day smallint,
  birthday_email boolean not null default false,
  marketing_email boolean not null default false,
  check (alternate_phone is null or mobile_phone is not null),
  check ((birthday_month is null) = (birthday_day is null)),
  check (birthday_month is null or (
    birthday_month between 1 and 12 and birthday_day between 1 and
    case birthday_month when 2 then 29 when 4 then 30 when 6 then 30
      when 9 then 30 when 11 then 30 else 31 end
  )),
  check (birthday_email = (birthday_month is not null))
);

alter table public.client_account_profiles enable row level security;
revoke all on public.client_account_profiles from public, anon, authenticated;
grant select, insert, update on public.client_account_profiles to authenticated;

create function public.verified_profile_owner()
returns uuid language sql stable security definer
set search_path = ''
as $$
  select id
  from auth.users
  where id = (select auth.uid()) and email_confirmed_at is not null
$$;

revoke all on function public.verified_profile_owner() from public, anon, authenticated;
grant execute on function public.verified_profile_owner() to authenticated;

create policy client_profile_read on public.client_account_profiles for select to authenticated
  using (user_id = (select public.verified_profile_owner()));
create policy client_profile_create on public.client_account_profiles for insert to authenticated
  with check (user_id = (select public.verified_profile_owner()));
create policy client_profile_edit on public.client_account_profiles for update to authenticated
  using (user_id = (select public.verified_profile_owner()))
  with check (user_id = (select public.verified_profile_owner()));

create table public.client_email_preference_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  purpose text not null check (purpose in ('birthday', 'sz_promos')),
  allowed boolean not null,
  wording_version text not null,
  changed_at timestamptz not null default now()
);

alter table public.client_email_preference_events enable row level security;
revoke all on public.client_email_preference_events from public, anon, authenticated;

create function public.record_client_profile_preferences()
returns trigger language plpgsql security definer
set search_path = ''
as $$
declare
  previous_birthday boolean := false;
  previous_marketing boolean := false;
begin
  if tg_op = 'UPDATE' then
    previous_birthday := old.birthday_email;
    previous_marketing := old.marketing_email;
  end if;

  if new.birthday_email is distinct from previous_birthday then
    insert into public.client_email_preference_events (user_id, purpose, allowed, wording_version)
    values (new.user_id, 'birthday', new.birthday_email, 'client-profile-v1');
  end if;

  if new.marketing_email is distinct from previous_marketing then
    insert into public.client_email_preference_events (user_id, purpose, allowed, wording_version)
    values (new.user_id, 'sz_promos', new.marketing_email, 'client-profile-v1');
  end if;

  return null;
end;
$$;

revoke all on function public.record_client_profile_preferences() from public, anon, authenticated;
create trigger client_profile_preferences
after insert or update on public.client_account_profiles
for each row execute function public.record_client_profile_preferences();
