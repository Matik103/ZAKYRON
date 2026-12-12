-- Account profile fields and append-only legal acceptance.
-- profiles.user_id remains the key that references auth.users. It is not renamed.
-- Optional archive, research, family, and publication permissions are not created here.

alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists account_status text not null default 'active';

alter table public.profiles
  drop constraint if exists profiles_account_status_known;
alter table public.profiles
  add constraint profiles_account_status_known
  check (account_status in ('active', 'suspended', 'closed'));

alter table public.profiles
  drop constraint if exists profiles_display_name_length;
alter table public.profiles
  add constraint profiles_display_name_length
  check (display_name is null or char_length(display_name) between 1 and 80);

alter table public.profiles
  drop constraint if exists profiles_avatar_url_https;
alter table public.profiles
  add constraint profiles_avatar_url_https
  check (avatar_url is null or (char_length(avatar_url) <= 500 and avatar_url ~ '^https://'));

create or replace function public.protect_profile_fields()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if tg_op = 'INSERT' and new.account_status is distinct from 'active' then
      raise exception 'Account status cannot be set by the account holder';
    end if;
    if tg_op = 'UPDATE' and (
      new.user_id is distinct from old.user_id
      or new.account_status is distinct from old.account_status
      or new.created_at is distinct from old.created_at
    ) then
      raise exception 'Privileged profile fields cannot be changed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields
before insert or update on public.profiles
for each row execute function public.protect_profile_fields();

revoke all on function public.protect_profile_fields() from public, anon, authenticated;

create table if not exists public.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null
    check (consent_type in (
      'terms_of_use', 'privacy_policy', 'human_record', 'public_publication',
      'research_participation', 'family_sharing', 'communications'
    )),
  status text not null check (status in ('granted', 'withdrawn')),
  policy_version text not null check (char_length(btrim(policy_version)) between 1 and 64),
  granted_at timestamptz,
  withdrawn_at timestamptz,
  source text not null check (source in ('registration', 'account')),
  created_at timestamptz not null default now(),
  constraint user_consents_grant_shape check (
    (status = 'granted' and granted_at is not null and withdrawn_at is null)
    or (status = 'withdrawn' and withdrawn_at is not null)
  )
);

create index if not exists user_consents_user_type_idx
  on public.user_consents (user_id, consent_type, created_at desc);

alter table public.user_consents enable row level security;

drop policy if exists "account reads own consent history" on public.user_consents;
create policy "account reads own consent history" on public.user_consents
for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "account appends own consent decision" on public.user_consents;
create policy "account appends own consent decision" on public.user_consents
for insert to authenticated with check (user_id = (select auth.uid()));

revoke all on public.user_consents from anon;
grant select, insert on public.user_consents to authenticated;

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := nullif(left(btrim(coalesce(new.raw_user_meta_data->>'display_name', '')), 80), '');
  insert into public.profiles(user_id, display_name)
  values (new.id, v_name)
  on conflict (user_id) do nothing;

  if coalesce(new.raw_user_meta_data->>'terms_accepted', '') = 'true'
     and coalesce(new.raw_user_meta_data->>'privacy_accepted', '') = 'true' then
    insert into public.user_consents (user_id, consent_type, status, policy_version, granted_at, source)
    values
      (new.id, 'terms_of_use', 'granted', '2026-12-12', now(), 'registration'),
      (new.id, 'privacy_policy', 'granted', '2026-12-12', now(), 'registration');
  end if;
  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

comment on table public.user_consents is
  'Append-only account decisions. Registration records only terms and privacy. It does not grant research, family sharing, publication, or a human record.';
