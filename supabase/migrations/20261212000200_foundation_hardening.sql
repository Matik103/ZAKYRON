-- ZAKYRON foundation hardening
-- Account owners cannot self-verify identity, evidence, or life status.

create or replace function public.protect_record_verification_fields()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if new.life_status is distinct from old.life_status
       or new.evidence_class is distinct from old.evidence_class
       or new.archived_at is distinct from old.archived_at then
      raise exception 'Verification and archival state require an authorised review process';
    end if;
  end if;
  return new;
end;
$$;

create trigger human_records_protect_verification
before update on public.human_records
for each row execute function public.protect_record_verification_fields();

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_zakyron on auth.users;
create trigger on_auth_user_created_zakyron
after insert on auth.users
for each row execute function public.handle_new_auth_user();

drop policy if exists "record owner manages evidence" on public.evidence_items;
create policy "record owner reads evidence" on public.evidence_items
for select to authenticated
using (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())));
create policy "record owner submits evidence" on public.evidence_items
for insert to authenticated
with check (
  submitted_by = (select auth.uid()) and reviewed_at is null and review_outcome is null
  and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid()))
);

drop policy if exists "record owner manages correction requests" on public.correction_requests;
create policy "record owner reads correction requests" on public.correction_requests
for select to authenticated
using (requested_by = (select auth.uid()) and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())));
create policy "record owner submits correction requests" on public.correction_requests
for insert to authenticated
with check (
  requested_by = (select auth.uid()) and status = 'submitted' and resolved_at is null
  and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid()))
);

drop policy if exists "research applicant manages own requests" on public.research_access_requests;
create policy "research applicant reads own requests" on public.research_access_requests
for select to authenticated using (applicant_user_id = (select auth.uid()));
create policy "research applicant submits own requests" on public.research_access_requests
for insert to authenticated
with check (applicant_user_id = (select auth.uid()) and status = 'submitted' and reviewed_at is null);

drop policy if exists "record owner manages relationships" on public.record_relationships;
create policy "record owner reads relationships" on public.record_relationships
for select to authenticated
using (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())));
create policy "record owner creates relationships" on public.record_relationships
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid()))
  and (related_record_id is null or exists (
    select 1 from public.human_records related
    where related.id = related_record_id and related.owner_user_id = (select auth.uid())
  ))
);

-- Archive Storage remains private with no client access policies until a signed
-- upload/download workflow, content validation, and retention controls exist.
