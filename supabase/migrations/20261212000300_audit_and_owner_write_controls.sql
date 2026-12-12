-- ZAKYRON security and audit hardening v3
-- Metadata-only audit events and stricter owner write boundaries.
-- This migration does not authorise production collection of sensitive data.

create table public.record_audit_events (
  id uuid primary key default gen_random_uuid(),
  record_id uuid,
  actor_user_id uuid,
  entity_type text not null check (entity_type in ('human_record','life_event','archive_item','consent')),
  entity_id uuid not null,
  action text not null check (action in ('created','updated','deleted')),
  occurred_at timestamptz not null default now(),
  request_id text
);
create index record_audit_events_record_time_idx on public.record_audit_events(record_id, occurred_at desc);
create index record_audit_events_actor_time_idx on public.record_audit_events(actor_user_id, occurred_at desc);
alter table public.record_audit_events enable row level security;
create policy "record owners read audit events" on public.record_audit_events
for select to authenticated using (
  record_id is not null and exists (
    select 1 from public.human_records r
    where r.id = record_audit_events.record_id and r.owner_user_id = (select auth.uid())
  )
);
revoke all on public.record_audit_events from anon, authenticated;
grant select on public.record_audit_events to authenticated;

create or replace function public.write_record_audit_event()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_record_id uuid;
  v_entity_id uuid;
  v_action text;
begin
  if TG_OP = 'DELETE' then
    v_record_id := old.record_id;
    v_entity_id := old.id;
    v_action := 'deleted';
  elsif TG_OP = 'INSERT' then
    if TG_TABLE_NAME = 'human_records' then v_record_id := new.id;
    else v_record_id := new.record_id; end if;
    v_entity_id := new.id;
    v_action := 'created';
  else
    if TG_TABLE_NAME = 'human_records' then v_record_id := new.id;
    else v_record_id := new.record_id; end if;
    v_entity_id := new.id;
    v_action := 'updated';
  end if;

  insert into public.record_audit_events(record_id, actor_user_id, entity_type, entity_id, action, request_id)
  values (
    v_record_id, auth.uid(),
    case TG_TABLE_NAME
      when 'human_records' then 'human_record'
      when 'life_events' then 'life_event'
      when 'archive_items' then 'archive_item'
      when 'consent_grants' then 'consent'
    end,
    v_entity_id, v_action,
    nullif(current_setting('request.headers', true)::jsonb ->> 'x-request-id', '')
  );
  if TG_OP = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.write_record_audit_event() from public, anon, authenticated;

create trigger audit_human_records after insert or update or delete on public.human_records
for each row execute function public.write_record_audit_event();
create trigger audit_life_events after insert or update or delete on public.life_events
for each row execute function public.write_record_audit_event();
create trigger audit_archive_items after insert or update or delete on public.archive_items
for each row execute function public.write_record_audit_event();
create trigger audit_consent_grants after insert on public.consent_grants
for each row execute function public.write_record_audit_event();

-- Prevent a new account from inserting a pre-verified, deceased, or archived record.
create or replace function public.protect_record_insert_fields()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if new.life_status <> 'living'
       or new.evidence_class <> 'provisional'
       or new.archived_at is not null then
      raise exception 'Initial verification and archival state require an authorised workflow';
    end if;
  end if;
  return new;
end;
$$;
create trigger human_records_protect_insert before insert on public.human_records
for each row execute function public.protect_record_insert_fields();
revoke all on function public.protect_record_insert_fields() from public, anon, authenticated;

-- Owner-authored life events are private and self-confirmed only.
drop policy if exists "record owner manages life events" on public.life_events;
create policy "record owner reads life events" on public.life_events
for select to authenticated using (exists (
  select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())
));
create policy "record owner creates self-confirmed life events" on public.life_events
for insert to authenticated with check (
  created_by = (select auth.uid()) and evidence_class = 'self_confirmed' and visibility = 'private'
  and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid()))
);
create policy "record owner updates own life events" on public.life_events
for update to authenticated
using (created_by = (select auth.uid()) and exists (
  select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())
))
with check (
  created_by = (select auth.uid()) and evidence_class = 'self_confirmed' and visibility = 'private'
  and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid()))
);
create policy "record owner deletes own life events" on public.life_events
for delete to authenticated using (
  created_by = (select auth.uid()) and exists (
    select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())
  )
);

-- Keep archive metadata private until explicit sharing and object-storage flows exist.
drop policy if exists "record owner manages archive items" on public.archive_items;
create policy "record owner reads archive metadata" on public.archive_items
for select to authenticated using (exists (
  select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())
));
create policy "record owner creates private archive metadata" on public.archive_items
for insert to authenticated with check (
  created_by = (select auth.uid()) and visibility = 'private'
  and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid()))
);
create policy "record owner updates private archive metadata" on public.archive_items
for update to authenticated
using (created_by = (select auth.uid()) and exists (
  select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())
))
with check (
  created_by = (select auth.uid()) and visibility = 'private'
  and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid()))
);
create policy "record owner deletes own archive metadata" on public.archive_items
for delete to authenticated using (
  created_by = (select auth.uid()) and exists (
    select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())
  )
);

alter table public.consent_grants
  add constraint consent_context_is_object check (jsonb_typeof(context) = 'object'),
  add constraint consent_context_size_limit check (octet_length(context::text) <= 4096),
  add constraint consent_policy_version_not_blank check (length(trim(policy_version)) between 1 and 64),
  add constraint consent_explanation_version_not_blank check (length(trim(explanation_version)) between 1 and 64);

revoke all on function public.protect_record_verification_fields() from public, anon, authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

comment on table public.record_audit_events is
  'Append-only metadata audit trail. Never store personal content, health data, credentials, or uploaded file contents.';
comment on column public.human_records.evidence_class is
  'User-created records are provisional; verification classes require authorised review.';
