-- Invite-only staff accounts and review access for ordinary user submissions.
-- Standard accounts still sign up on the public site. Staff accounts are created
-- by an administrator and become active only after the invited person sets a password.
-- Private archive browsing is not granted. Review functions return the minimum
-- fields needed to decide a submitted request.

create table if not exists public.staff_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  role text not null check (role in ('admin', 'moderator', 'atlas_reviewer')),
  status text not null default 'invited' check (status in ('invited', 'active', 'disabled')),
  invited_by uuid references auth.users(id) on delete set null,
  invited_at timestamptz not null default now(),
  activated_at timestamptz,
  disabled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_accounts_email_length check (char_length(email) between 5 and 254),
  constraint staff_accounts_display_name_length check (display_name is null or char_length(display_name) between 1 and 80)
);

create unique index if not exists staff_accounts_email_idx
  on public.staff_accounts (lower(email));

create table if not exists public.staff_audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  subject_user_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('invited', 'activated', 'disabled', 'role_changed', 'bootstrapped')),
  detail text,
  created_at timestamptz not null default now(),
  constraint staff_audit_detail_length check (detail is null or char_length(detail) between 1 and 500)
);

create index if not exists staff_audit_events_created_idx
  on public.staff_audit_events (created_at desc);

alter table public.staff_accounts enable row level security;
alter table public.staff_audit_events enable row level security;

revoke all on public.staff_accounts from public, anon, authenticated;
revoke all on public.staff_audit_events from public, anon, authenticated;
grant select on public.staff_accounts to authenticated;
grant select on public.staff_audit_events to authenticated;
grant select, insert, update on public.staff_accounts to service_role;
grant select, insert on public.staff_audit_events to service_role;

create or replace function public.staff_account_active(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_accounts s
    where s.user_id = (select auth.uid())
      and s.status = 'active'
      and s.role = any (p_roles)
  );
$$;

create or replace function public.is_staff_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.staff_account_active(array['admin']);
$$;

create or replace function public.is_zakyron_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'zakyron_moderator', 'false') = 'true'
      or public.staff_account_active(array['admin', 'moderator']);
$$;

create or replace function public.is_atlas_reviewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'atlas_reviewer', 'false') = 'true'
      or public.staff_account_active(array['admin', 'atlas_reviewer']);
$$;

revoke all on function public.staff_account_active(text[]) from public, anon;
revoke all on function public.is_staff_admin() from public, anon;
revoke all on function public.is_zakyron_moderator() from public;
revoke all on function public.is_atlas_reviewer() from public, anon;
grant execute on function public.staff_account_active(text[]) to authenticated;
grant execute on function public.is_staff_admin() to authenticated;
grant execute on function public.is_zakyron_moderator() to authenticated, anon;
grant execute on function public.is_atlas_reviewer() to authenticated;

drop policy if exists "Staff read own account" on public.staff_accounts;
create policy "Staff read own account"
on public.staff_accounts for select to authenticated
using (user_id = (select auth.uid()) or public.is_staff_admin());

drop policy if exists "Admins read staff audit" on public.staff_audit_events;
create policy "Admins read staff audit"
on public.staff_audit_events for select to authenticated
using (public.is_staff_admin());

create or replace function public.current_staff_account()
returns table (
  user_id uuid,
  email text,
  display_name text,
  role text,
  status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.user_id, s.email, s.display_name, s.role, s.status
  from public.staff_accounts s
  where s.user_id = (select auth.uid())
    and s.status in ('invited', 'active');
$$;

create or replace function public.activate_own_staff_account()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  if (select auth.uid()) is null then
    raise exception 'A signed-in staff session is required';
  end if;
  select status into v_status
  from public.staff_accounts
  where user_id = (select auth.uid())
  for update;
  if v_status is null then
    raise exception 'This account is not a staff account';
  end if;
  if v_status = 'disabled' then
    raise exception 'This staff account is disabled';
  end if;
  if v_status = 'active' then
    return 'active';
  end if;
  update public.staff_accounts
  set status = 'active',
      activated_at = now(),
      updated_at = now()
  where user_id = (select auth.uid());
  insert into public.staff_audit_events(actor_user_id, subject_user_id, action, detail)
  values ((select auth.uid()), (select auth.uid()), 'activated', 'Staff password setup completed');
  return 'active';
end;
$$;

create or replace function public.disable_staff_account(p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff_admin() then
    raise exception 'Administrator permission is required';
  end if;
  if p_user_id is null or p_user_id = (select auth.uid()) then
    raise exception 'An administrator cannot disable their own account';
  end if;
  update public.staff_accounts
  set status = 'disabled',
      disabled_at = now(),
      updated_at = now()
  where user_id = p_user_id
    and status <> 'disabled';
  if not found then
    raise exception 'That staff account is not available';
  end if;
  insert into public.staff_audit_events(actor_user_id, subject_user_id, action, detail)
  values ((select auth.uid()), p_user_id, 'disabled', 'Staff access disabled');
  return 'disabled';
end;
$$;

create or replace function public.bootstrap_staff_admin(
  p_user_id uuid,
  p_email text,
  p_display_name text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Bootstrap requires the service role';
  end if;
  if exists (select 1 from public.staff_accounts where role = 'admin' and status = 'active') then
    raise exception 'An active administrator already exists';
  end if;
  insert into public.staff_accounts(user_id, email, display_name, role, status, activated_at)
  values (p_user_id, lower(trim(p_email)), nullif(trim(coalesce(p_display_name, '')), ''), 'admin', 'active', now())
  on conflict (user_id) do update
    set email = excluded.email,
        display_name = excluded.display_name,
        role = 'admin',
        status = 'active',
        activated_at = coalesce(public.staff_accounts.activated_at, now()),
        disabled_at = null,
        updated_at = now();
  insert into public.staff_audit_events(actor_user_id, subject_user_id, action, detail)
  values (p_user_id, p_user_id, 'bootstrapped', 'First administrator recorded');
  return 'active';
end;
$$;

revoke all on function public.current_staff_account() from public, anon;
revoke all on function public.activate_own_staff_account() from public, anon;
revoke all on function public.disable_staff_account(uuid) from public, anon;
revoke all on function public.bootstrap_staff_admin(uuid, text, text) from public, anon, authenticated;
grant execute on function public.current_staff_account() to authenticated;
grant execute on function public.activate_own_staff_account() to authenticated;
grant execute on function public.disable_staff_account(uuid) to authenticated;
grant execute on function public.bootstrap_staff_admin(uuid, text, text) to service_role;

-- Existing reviewer gates now accept either the historical JWT claim or an active staff row.
drop policy if exists "Atlas reviewers read death report queue" on public.death_reports;
create policy "Atlas reviewers read death report queue"
on public.death_reports for select to authenticated
using (public.is_atlas_reviewer());

drop policy if exists "Atlas reviewers read event review queue" on public.life_events;
create policy "Atlas reviewers read event review queue"
on public.life_events for select to authenticated
using (
  public.is_atlas_reviewer()
  and event_type in ('birth', 'death_report')
);

drop policy if exists "Atlas reviewers read submitted event evidence" on public.evidence_items;
create policy "Atlas reviewers read submitted event evidence"
on public.evidence_items for select to authenticated
using (
  public.is_atlas_reviewer()
  and life_event_id is not null
  and exists (
    select 1 from public.life_events e
    where e.id = evidence_items.life_event_id
      and e.event_type in ('birth', 'death_report')
  )
);

drop policy if exists "Moderators update moderation state" on public.perspective_contributions;
create policy "Moderators update moderation state"
on public.perspective_contributions for update to authenticated
using (public.is_zakyron_moderator())
with check (public.is_zakyron_moderator());

drop policy if exists "Moderators manage reports" on public.perspective_reports;
create policy "Moderators manage reports"
on public.perspective_reports for all to authenticated
using (public.is_zakyron_moderator())
with check (public.is_zakyron_moderator());

drop policy if exists "Moderators read moderation events" on public.perspective_moderation_events;
create policy "Moderators read moderation events"
on public.perspective_moderation_events for select to authenticated
using (public.is_zakyron_moderator());

drop policy if exists "Atlas reviewers read submitted evidence media metadata" on public.archive_media_attachments;
create policy "Atlas reviewers read submitted evidence media metadata"
on public.archive_media_attachments for select to authenticated
using (
  scan_status = 'content_checked'
  and public.is_atlas_reviewer()
  and (
    (parent_type = 'death_report' and exists (
      select 1 from public.death_reports d where d.id = parent_id
    ))
    or (parent_type = 'evidence_item' and exists (
      select 1 from public.evidence_items e
      join public.life_events le on le.id = e.life_event_id
      where e.id = parent_id and le.event_type in ('birth', 'death_report')
    ))
  )
);

drop policy if exists "Perspective moderators read submitted media metadata" on public.archive_media_attachments;
create policy "Perspective moderators read submitted media metadata"
on public.archive_media_attachments for select to authenticated
using (
  scan_status = 'content_checked'
  and public.is_zakyron_moderator()
  and parent_type = 'perspective_contribution'
  and exists (
    select 1 from public.perspective_contributions p
    where p.id = parent_id
      and p.visibility = 'public'
      and p.moderation_status in ('pending_review', 'published', 'returned')
  )
);

drop policy if exists "Staff admins read correction media metadata" on public.archive_media_attachments;
create policy "Staff admins read correction media metadata"
on public.archive_media_attachments for select to authenticated
using (
  scan_status = 'content_checked'
  and public.is_staff_admin()
  and parent_type = 'correction_request'
);

drop policy if exists "Archive reviewers read submitted media" on storage.objects;
create policy "Archive reviewers read submitted media"
on storage.objects for select to authenticated
using (
  bucket_id = 'human-archive-private'
  and exists (
    select 1 from public.archive_media_attachments a
    where a.storage_object_path = storage.objects.name
      and a.scan_status = 'content_checked'
      and (
        (
          public.is_atlas_reviewer()
          and (
            a.parent_type = 'death_report'
            or (a.parent_type = 'evidence_item' and exists (
              select 1 from public.evidence_items e
              join public.life_events le on le.id = e.life_event_id
              where e.id = a.parent_id and le.event_type in ('birth', 'death_report')
            ))
          )
        )
        or (
          public.is_zakyron_moderator()
          and a.parent_type = 'perspective_contribution'
          and exists (
            select 1 from public.perspective_contributions p
            where p.id = a.parent_id
              and p.visibility = 'public'
              and p.moderation_status in ('pending_review', 'published', 'returned')
          )
        )
        or (
          public.is_staff_admin()
          and a.parent_type = 'correction_request'
        )
      )
  )
);

create or replace function public.review_life_event(
  p_event_id uuid,
  p_decision text,
  p_review_note text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.life_events%rowtype;
begin
  if not public.is_atlas_reviewer() or auth.uid() is null then
    raise exception 'Atlas reviewer permission is required';
  end if;
  if p_decision not in ('under_review','verified','rejected') then
    raise exception 'Choose a valid review decision';
  end if;
  if p_review_note is null or char_length(trim(p_review_note)) < 20
     or char_length(p_review_note) > 2000 then
    raise exception 'A review note of at least 20 characters is required';
  end if;

  select * into v_event
  from public.life_events
  where id = p_event_id
    and event_type in ('birth','death_report')
  for update;
  if not found then raise exception 'The event is not available for review'; end if;
  if v_event.verification_status in ('verified','rejected') then
    raise exception 'This event has already received a final decision';
  end if;
  if p_decision = 'verified'
     and not exists (
       select 1 from public.evidence_items evidence
       where evidence.life_event_id = v_event.id
     ) then
    raise exception 'A birth or death event requires at least one recorded evidence item before verification';
  end if;

  perform set_config('app.atlas_review_authorized', 'true', true);

  update public.life_events
  set verification_status = p_decision,
      reviewed_at = now(),
      reviewed_by = auth.uid(),
      review_note = trim(p_review_note)
  where id = v_event.id;

  insert into public.atlas_event_reviews(life_event_id, reviewer_user_id, decision, review_note)
  values (v_event.id, auth.uid(), p_decision, trim(p_review_note));

  if v_event.event_type = 'death_report' and p_decision = 'verified' then
    update public.human_records
    set life_status = 'death_verified'
    where id = v_event.record_id;
  end if;

  if p_decision in ('verified','rejected') then
    perform public.refresh_public_atlas_aggregates();
  end if;

  return 'The event review decision was recorded.';
end;
$$;

create or replace function public.review_death_report(
  p_report_id uuid,
  p_decision text,
  p_review_note text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_report public.death_reports%rowtype;
  v_event_id uuid;
  v_updated integer;
begin
  if not public.is_atlas_reviewer() or auth.uid() is null then
    raise exception 'Atlas reviewer permission is required';
  end if;
  if p_decision not in ('under_review','verified','rejected') then
    raise exception 'Choose a valid review decision';
  end if;
  if p_review_note is null or char_length(trim(p_review_note)) < 20
     or char_length(p_review_note) > 2000 then
    raise exception 'A review note of at least 20 characters is required';
  end if;

  select * into v_report from public.death_reports where id = p_report_id for update;
  if not found then raise exception 'The report is not available for review'; end if;
  if v_report.status in ('verified','rejected') then raise exception 'This report has a final decision'; end if;

  perform set_config('app.atlas_review_authorized', 'true', true);

  update public.death_reports
  set status = p_decision,
      reviewed_at = now(),
      reviewed_by = auth.uid(),
      review_note = trim(p_review_note)
  where id = v_report.id;

  insert into public.death_report_reviews(death_report_id, reviewer_user_id, decision, review_note)
  values (v_report.id, auth.uid(), p_decision, trim(p_review_note));

  if p_decision = 'verified' then
    update public.human_records
    set life_status = 'death_verified'
    where id = v_report.target_record_id
      and life_status = 'living';
    get diagnostics v_updated = row_count;
    if v_updated <> 1 then
      raise exception 'The subject record is no longer eligible for a death-status change';
    end if;

    insert into public.life_events (
      record_id, event_type, title, description, occurred_on, date_precision,
      place_label, location_kind, location_precision, location_label,
      location_latitude, location_longitude, geocoding_provider,
      verification_status, reviewed_at, reviewed_by, review_note,
      visibility, evidence_class, created_by
    ) values (
      v_report.target_record_id, 'death_report', 'Death recorded',
      'Reported by an authorised family or community contact. Source and review details are held privately.',
      v_report.occurred_on, v_report.date_precision, v_report.place_label,
      'deathplace', v_report.location_precision, v_report.place_label,
      v_report.location_latitude, v_report.location_longitude, v_report.geocoding_provider,
      'verified', now(), auth.uid(), trim(p_review_note),
      'private',
      'provisional'::public.record_evidence_class,
      v_report.reported_by
    ) returning id into v_event_id;

    insert into public.evidence_items (
      record_id, life_event_id, source_type, source_description, evidence_reference, submitted_by
    ) values (
      v_report.target_record_id, v_event_id, v_report.source_type,
      v_report.source_description, v_report.evidence_reference, v_report.reported_by
    );

    insert into public.atlas_event_reviews(life_event_id, reviewer_user_id, decision, review_note)
    values (v_event_id, auth.uid(), 'verified', trim(p_review_note));

    perform public.refresh_public_atlas_aggregates();
  end if;

  return 'The death report review decision was recorded.';
end;
$$;

create or replace function public.refresh_public_atlas_aggregates()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows integer;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.is_atlas_reviewer() then
    raise exception 'Only an authorised Atlas reviewer or service may publish aggregates';
  end if;

  delete from public.public_atlas_aggregates;

  insert into public.public_atlas_aggregates (
    cell_id, event_type, period_year, event_count,
    center_lat, center_lon, source_label, methodology, published_at
  )
  with cells as (
    select
      e.event_type,
      extract(year from e.occurred_on)::integer as period_year,
      extensions.ST_SnapToGrid(e.location_geog::extensions.geometry, 1.0) as cell_geom,
      count(*)::integer as event_count
    from public.life_events e
    where e.event_type in ('birth','death_report')
      and e.verification_status = 'verified'
      and e.reviewed_at is not null
      and e.location_geog is not null
      and e.occurred_on is not null
      and e.date_precision in ('day','month','year')
    group by e.event_type, extract(year from e.occurred_on)::integer,
      extensions.ST_SnapToGrid(e.location_geog::extensions.geometry, 1.0)
    having count(*) >= 10
  )
  select
    event_type || ':' || period_year::text || ':' ||
      round(extensions.ST_X(cell_geom)::numeric, 0)::text || ':' ||
      round(extensions.ST_Y(cell_geom)::numeric, 0)::text,
    event_type,
    period_year,
    event_count,
    extensions.ST_Y(cell_geom),
    extensions.ST_X(cell_geom),
    'ZAKYRON reviewed archive events',
    'One-degree geographic cells; only reviewed events; minimum cell count 10; calendar-year grouping. No individual identifiers or exact coordinates are published.',
    now()
  from cells;

  get diagnostics v_rows = row_count;
  return v_rows;
end;
$$;

alter table public.archive_rights_requests
  add column if not exists resolution_note text;

alter table public.archive_rights_requests
  drop constraint if exists archive_rights_resolution_note_length;
alter table public.archive_rights_requests
  add constraint archive_rights_resolution_note_length
  check (resolution_note is null or char_length(resolution_note) between 1 and 2000);

grant select on public.contact_inquiries to authenticated;
grant select on public.research_access_requests to authenticated;
grant select on public.correction_requests to authenticated;
grant select on public.archive_rights_requests to authenticated;

drop policy if exists "Staff admins read contact inquiries" on public.contact_inquiries;
create policy "Staff admins read contact inquiries"
on public.contact_inquiries for select to authenticated
using (public.is_staff_admin());

drop policy if exists "Staff admins read research access requests" on public.research_access_requests;
create policy "Staff admins read research access requests"
on public.research_access_requests for select to authenticated
using (public.is_staff_admin());

drop policy if exists "Staff admins read correction requests" on public.correction_requests;
create policy "Staff admins read correction requests"
on public.correction_requests for select to authenticated
using (public.is_staff_admin());

drop policy if exists "Staff admins read rights requests" on public.archive_rights_requests;
create policy "Staff admins read rights requests"
on public.archive_rights_requests for select to authenticated
using (public.is_staff_admin());

create or replace function public.admin_queue_counts()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_counts jsonb := '{}'::jsonb;
begin
  if (select auth.uid()) is null then
    raise exception 'A signed-in staff session is required';
  end if;
  if public.is_zakyron_moderator() then
    v_counts := v_counts || jsonb_build_object(
      'perspective_contributions', (select count(*) from public.perspective_contributions where visibility = 'public' and moderation_status = 'pending_review'),
      'perspective_comments', (select count(*) from public.perspective_comments where moderation_status = 'pending_review'),
      'perspective_reports', (select count(*) from public.perspective_reports where status in ('open', 'reviewing')),
      'perspective_appeals', (select count(*) from public.perspective_appeals where status = 'open')
    );
  end if;
  if public.is_atlas_reviewer() then
    v_counts := v_counts || jsonb_build_object(
      'atlas_events', (select count(*) from public.life_events where event_type in ('birth', 'death_report') and verification_status in ('reported', 'under_review', 'unreviewed')),
      'death_reports', (select count(*) from public.death_reports where status in ('reported', 'under_review'))
    );
  end if;
  if public.is_staff_admin() then
    v_counts := v_counts || jsonb_build_object(
      'corrections', (select count(*) from public.correction_requests where status in ('submitted', 'under_review')),
      'rights_requests', (select count(*) from public.archive_rights_requests where status in ('submitted', 'under_review')),
      'contact_inquiries', (select count(*) from public.contact_inquiries where status in ('new', 'reviewing')),
      'research_requests', (select count(*) from public.research_access_requests where status in ('submitted', 'under_review'))
    );
  end if;
  return v_counts;
end;
$$;

create or replace function public.admin_correction_queue()
returns table (
  id uuid,
  reason text,
  status text,
  created_at timestamptz,
  record_display_name text,
  birth_place_label text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff_admin() then
    raise exception 'Administrator permission is required';
  end if;
  return query
  select c.id, c.reason, c.status, c.created_at, r.display_name, r.birth_place_label
  from public.correction_requests c
  join public.human_records r on r.id = c.record_id
  where c.status in ('submitted', 'under_review')
  order by c.created_at asc;
end;
$$;

create or replace function public.review_correction_request(
  p_request_id uuid,
  p_decision text,
  p_note text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff_admin() then
    raise exception 'Administrator permission is required';
  end if;
  if p_decision not in ('under_review', 'accepted', 'declined') then
    raise exception 'Choose a valid review decision';
  end if;
  if p_note is null or char_length(trim(p_note)) < 10 or char_length(p_note) > 2000 then
    raise exception 'A review note of at least 10 characters is required';
  end if;
  update public.correction_requests
  set status = p_decision,
      resolution_note = trim(p_note),
      resolved_at = case when p_decision in ('accepted', 'declined') then now() else null end
  where id = p_request_id
    and status in ('submitted', 'under_review');
  if not found then
    raise exception 'That correction request is not available for review';
  end if;
  return p_decision;
end;
$$;

create or replace function public.review_rights_request(
  p_request_id uuid,
  p_decision text,
  p_note text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff_admin() then
    raise exception 'Administrator permission is required';
  end if;
  if p_decision not in ('under_review', 'completed', 'declined') then
    raise exception 'Choose a valid review decision';
  end if;
  if p_note is null or char_length(trim(p_note)) < 10 or char_length(p_note) > 2000 then
    raise exception 'A review note of at least 10 characters is required';
  end if;
  update public.archive_rights_requests
  set status = p_decision,
      resolution_note = trim(p_note),
      resolved_at = case when p_decision in ('completed', 'declined') then now() else null end
  where id = p_request_id
    and status in ('submitted', 'under_review');
  if not found then
    raise exception 'That rights request is not available for review';
  end if;
  return p_decision;
end;
$$;

create or replace function public.review_contact_inquiry(
  p_inquiry_id uuid,
  p_status text,
  p_note text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff_admin() then
    raise exception 'Administrator permission is required';
  end if;
  if p_status not in ('reviewing', 'responded', 'closed') then
    raise exception 'Choose a valid inquiry status';
  end if;
  if p_note is not null and char_length(p_note) > 2000 then
    raise exception 'That internal note is too long';
  end if;
  update public.contact_inquiries
  set status = p_status::public.inquiry_status,
      internal_note = nullif(trim(coalesce(p_note, '')), ''),
      responded_at = case when p_status in ('responded', 'closed') then now() else responded_at end
  where id = p_inquiry_id
    and status in ('new', 'reviewing', 'responded');
  if not found then
    raise exception 'That inquiry is not available for review';
  end if;
  return p_status;
end;
$$;

create or replace function public.review_research_access_request(
  p_request_id uuid,
  p_decision text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff_admin() then
    raise exception 'Administrator permission is required';
  end if;
  if p_decision not in ('under_review', 'approved', 'declined') then
    raise exception 'Choose a valid review decision';
  end if;
  update public.research_access_requests
  set status = p_decision,
      reviewed_at = case when p_decision in ('approved', 'declined') then now() else reviewed_at end
  where id = p_request_id
    and status in ('submitted', 'under_review');
  if not found then
    raise exception 'That research request is not available for review';
  end if;
  return p_decision;
end;
$$;

revoke all on function public.admin_queue_counts() from public, anon;
revoke all on function public.admin_correction_queue() from public, anon;
revoke all on function public.review_correction_request(uuid, text, text) from public, anon;
revoke all on function public.review_rights_request(uuid, text, text) from public, anon;
revoke all on function public.review_contact_inquiry(uuid, text, text) from public, anon;
revoke all on function public.review_research_access_request(uuid, text) from public, anon;
grant execute on function public.admin_queue_counts() to authenticated;
grant execute on function public.admin_correction_queue() to authenticated;
grant execute on function public.review_correction_request(uuid, text, text) to authenticated;
grant execute on function public.review_rights_request(uuid, text, text) to authenticated;
grant execute on function public.review_contact_inquiry(uuid, text, text) to authenticated;
grant execute on function public.review_research_access_request(uuid, text) to authenticated;

comment on table public.staff_accounts is 'Invite-only staff accounts. Ordinary users cannot create these rows.';
comment on function public.is_staff_admin() is 'True only for an active administrator staff account.';
