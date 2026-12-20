-- After a human record is created, the owner cannot rewrite it.
-- Later changes go through a correction request or archive staff.
-- Family notes stay private to the owner and do not open another person's archive.

revoke update on public.human_records from authenticated;

drop policy if exists "record owner updates own records" on public.human_records;

create or replace function public.protect_locked_human_record()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- PostgREST owner sessions run as authenticated. Authorised review functions
  -- are security definer and run as the function owner, so they can still
  -- update life status after a verified death report.
  if current_user in ('authenticated', 'anon') then
    raise exception 'A saved human record can only be changed by contacting the archive';
  end if;
  return new;
end;
$$;

drop trigger if exists human_records_lock_owner_updates on public.human_records;
create trigger human_records_lock_owner_updates
before update on public.human_records
for each row execute function public.protect_locked_human_record();

revoke all on function public.protect_locked_human_record() from public, anon, authenticated;

alter table public.record_relationships
  add column if not exists related_person_label text;

alter table public.record_relationships
  drop constraint if exists record_relationships_person_label_length;
alter table public.record_relationships
  add constraint record_relationships_person_label_length
  check (
    related_person_label is null
    or char_length(btrim(related_person_label)) between 1 and 120
  );

alter table public.record_relationships
  drop constraint if exists record_relationships_label_length;
alter table public.record_relationships
  add constraint record_relationships_label_length
  check (char_length(btrim(relationship_label)) between 2 and 80);

grant select, insert, delete on public.record_relationships to authenticated;
revoke all on public.record_relationships from anon;

drop policy if exists "record owner deletes relationships" on public.record_relationships;
create policy "record owner deletes relationships"
on public.record_relationships
for delete to authenticated
using (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.human_records r
    where r.id = record_id and r.owner_user_id = (select auth.uid())
  )
);

comment on column public.record_relationships.related_person_label is
  'Private name or description of a related person as recorded by the owner. This does not open another account or record.';
