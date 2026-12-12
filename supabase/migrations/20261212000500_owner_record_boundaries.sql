-- One provisional self-record per account, immutable identity columns,
-- honest date precision, and no self-granted generated likeness.

create unique index if not exists human_records_one_owner_idx
  on public.human_records (owner_user_id);

create or replace function public.protect_record_identity_fields()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if new.owner_user_id is distinct from old.owner_user_id
       or new.record_code is distinct from old.record_code then
      raise exception 'Record identity fields cannot be changed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists human_records_protect_identity on public.human_records;
create trigger human_records_protect_identity
before update on public.human_records
for each row execute function public.protect_record_identity_fields();

revoke all on function public.protect_record_identity_fields() from public, anon, authenticated;

alter table public.human_records
  drop constraint if exists human_records_unknown_birth_has_no_day;
alter table public.human_records
  add constraint human_records_unknown_birth_has_no_day
  check (birth_date_precision <> 'unknown' or birth_date is null);

alter table public.human_records
  drop constraint if exists human_records_year_birth_is_first_day;
alter table public.human_records
  add constraint human_records_year_birth_is_first_day
  check (
    birth_date is null
    or birth_date_precision <> 'year'
    or (extract(month from birth_date) = 1 and extract(day from birth_date) = 1)
  );

alter table public.human_records
  drop constraint if exists human_records_month_birth_is_first_day;
alter table public.human_records
  add constraint human_records_month_birth_is_first_day
  check (
    birth_date is null
    or birth_date_precision <> 'month'
    or extract(day from birth_date) = 1
  );

alter table public.life_events
  drop constraint if exists life_events_unknown_date_has_no_day;
alter table public.life_events
  add constraint life_events_unknown_date_has_no_day
  check (date_precision <> 'unknown' or occurred_on is null);

alter table public.life_events
  drop constraint if exists life_events_year_is_first_day;
alter table public.life_events
  add constraint life_events_year_is_first_day
  check (
    occurred_on is null
    or date_precision <> 'year'
    or (extract(month from occurred_on) = 1 and extract(day from occurred_on) = 1)
  );

alter table public.life_events
  drop constraint if exists life_events_month_is_first_day;
alter table public.life_events
  add constraint life_events_month_is_first_day
  check (
    occurred_on is null
    or date_precision <> 'month'
    or extract(day from occurred_on) = 1
  );

alter table public.consent_grants
  drop constraint if exists consent_no_self_granted_likeness;
alter table public.consent_grants
  add constraint consent_no_self_granted_likeness
  check (purpose <> 'legacy_interact' or decision = 'withdrawn');
