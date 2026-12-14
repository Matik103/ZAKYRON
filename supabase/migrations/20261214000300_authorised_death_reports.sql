-- Authorised third-party death reports.
-- A report is private and provisional until an Atlas reviewer verifies it.
-- Record-code lookup never confirms whether a record exists.

create table public.death_reports (
  id uuid primary key default gen_random_uuid(),
  target_record_id uuid not null references public.human_records(id) on delete restrict,
  reported_by uuid not null references auth.users(id) on delete restrict,
  relationship_label text not null check (char_length(trim(relationship_label)) between 3 and 120),
  occurred_on date,
  date_precision text not null check (date_precision in ('day','month','year','approximate','unknown')),
  place_label text,
  location_precision text not null default 'unknown'
    check (location_precision in ('exact','city','region','country','unknown')),
  location_latitude double precision,
  location_longitude double precision,
  location_geog extensions.geography(Point,4326),
  geocoding_provider text,
  source_type text not null check (source_type in ('document','institutional_record','family_witness','historical_source','other')),
  source_description text not null check (char_length(trim(source_description)) between 20 and 2000),
  evidence_reference text,
  status text not null default 'reported'
    check (status in ('reported','under_review','verified','rejected')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  review_note text,
  constraint death_reports_coordinate_pair
    check ((location_latitude is null and location_longitude is null) or (location_latitude between -90 and 90 and location_longitude between -180 and 180)),
  constraint death_reports_exact_requires_point
    check (location_precision <> 'exact' or location_latitude is not null),
  constraint death_reports_unknown_no_point
    check (location_precision <> 'unknown' or location_latitude is null),
  constraint death_reports_reference_length
    check (evidence_reference is null or char_length(evidence_reference) <= 500),
  constraint death_reports_place_length
    check (place_label is null or char_length(place_label) <= 240),
  constraint death_reports_geocoder_allowlist
    check (geocoding_provider is null or geocoding_provider in ('geoapify','manual')),
  constraint death_reports_review_note_length
    check (review_note is null or char_length(review_note) <= 2000),
  constraint death_reports_geocoder_allowlist
    check (geocoding_provider is null or geocoding_provider in ('geoapify','manual'))
);
create index death_reports_target_idx on public.death_reports(target_record_id, submitted_at desc);
create index death_reports_reporter_idx on public.death_reports(reported_by, submitted_at desc);
create index death_reports_location_idx on public.death_reports using gist(location_geog);

create or replace function public.set_death_report_geography()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.location_latitude is null or new.location_longitude is null then
    new.location_geog := null;
  else
    new.location_geog := extensions.ST_SetSRID(
      extensions.ST_MakePoint(new.location_longitude, new.location_latitude), 4326
    )::extensions.geography;
  end if;
  return new;
end;
$$;
create trigger death_reports_set_geography
before insert or update on public.death_reports
for each row execute function public.set_death_report_geography();
revoke all on function public.set_death_report_geography() from public, anon, authenticated;

alter table public.death_reports enable row level security;
create policy "reporter reads own death reports"
  on public.death_reports for select to authenticated
  using (reported_by = (select auth.uid()));
create policy "Atlas reviewers read death report queue"
  on public.death_reports for select to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'atlas_reviewer', 'false') = 'true');
revoke all on public.death_reports from anon, authenticated;
grant select on public.death_reports to authenticated;

create table public.death_report_attempts (
  id bigint generated always as identity primary key,
  reporter_user_id uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now()
);
create index death_report_attempts_reporter_time_idx on public.death_report_attempts(reporter_user_id, attempted_at desc);
alter table public.death_report_attempts enable row level security;
revoke all on public.death_report_attempts from public, anon, authenticated;

create table public.death_report_reviews (
  id uuid primary key default gen_random_uuid(),
  death_report_id uuid not null references public.death_reports(id) on delete restrict,
  reviewer_user_id uuid references auth.users(id),
  decision text not null check (decision in ('under_review','verified','rejected')),
  review_note text not null check (char_length(trim(review_note)) between 20 and 2000),
  reviewed_at timestamptz not null default now()
);
create index death_report_reviews_report_idx on public.death_report_reviews(death_report_id, reviewed_at desc);
alter table public.death_report_reviews enable row level security;
revoke all on public.death_report_reviews from public, anon, authenticated;

create or replace function public.submit_death_report(
  p_record_code uuid,
  p_relationship_label text,
  p_occurred_on date,
  p_date_precision text,
  p_place_label text,
  p_location_precision text,
  p_location_latitude double precision,
  p_location_longitude double precision,
  p_geocoding_provider text,
  p_source_type text,
  p_source_description text,
  p_evidence_reference text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record_id uuid;
  v_owner_id uuid;
  v_recent_count integer;
begin
  if auth.uid() is null then raise exception 'Sign in to submit a report'; end if;
  if p_record_code is null
     or p_relationship_label is null or char_length(trim(p_relationship_label)) not between 3 and 120
     or p_date_precision not in ('day','month','year','approximate','unknown')
     or p_location_precision not in ('exact','city','region','country','unknown')
     or p_source_type not in ('document','institutional_record','family_witness','historical_source','other')
     or p_source_description is null or char_length(trim(p_source_description)) not between 20 and 2000
     or (p_location_latitude is null) <> (p_location_longitude is null)
     or (p_location_latitude is not null and (p_location_latitude not between -90 and 90 or p_location_longitude not between -180 and 180))
     or (p_location_precision = 'exact' and p_location_latitude is null)
     or (p_location_precision = 'unknown' and p_location_latitude is not null)
     or (p_geocoding_provider is not null and p_geocoding_provider not in ('geoapify','manual'))
     or (p_evidence_reference is not null and char_length(p_evidence_reference) > 500) then
    raise exception 'The death report does not meet the submission requirements';
  end if;
  if p_date_precision = 'unknown' and p_occurred_on is not null then
    raise exception 'An unknown date cannot include a calendar value';
  end if;
  if p_date_precision <> 'unknown' and p_occurred_on is null and p_date_precision <> 'approximate' then
    raise exception 'The selected date precision requires a date';
  end if;
  if p_occurred_on is not null and (p_occurred_on > current_date or p_occurred_on < date '1800-01-01') then
    raise exception 'Enter a plausible death date';
  end if;

  select id, owner_user_id into v_record_id, v_owner_id
  from public.human_records
  where record_code = p_record_code
    and life_status = 'living';

  -- Same response for unknown, inactive, and self-owned codes; do not create an
  -- account-enumeration oracle. A subject's own account cannot report its death.
  if v_record_id is null or v_owner_id = auth.uid() then
    return 'If a matching eligible record exists, the report has been received for review.';
  end if;

  insert into public.death_report_attempts(reporter_user_id) values (auth.uid());
  select count(*) into v_recent_count
  from public.death_report_attempts
  where reporter_user_id = auth.uid()
    and attempted_at > now() - interval '24 hours';
  if v_recent_count > 10 then
    return 'The daily report limit has been reached. Please try again later.';
  end if;

  insert into public.death_reports (
    target_record_id, reported_by, relationship_label, occurred_on, date_precision,
    place_label, location_precision, location_latitude, location_longitude,
    geocoding_provider, source_type, source_description, evidence_reference
  ) values (
    v_record_id, auth.uid(), trim(p_relationship_label), p_occurred_on, p_date_precision,
    nullif(trim(p_place_label), ''), p_location_precision, p_location_latitude, p_location_longitude,
    p_geocoding_provider, p_source_type, trim(p_source_description), nullif(trim(p_evidence_reference), '')
  );

  return 'If a matching eligible record exists, the report has been received for review.';
end;
$$;
revoke all on function public.submit_death_report(uuid,text,date,text,text,text,double precision,double precision,text,text,text,text) from public, anon;
grant execute on function public.submit_death_report(uuid,text,date,text,text,text,double precision,double precision,text,text,text,text) to authenticated;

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
  if coalesce(auth.role(), '') <> 'service_role'
     and coalesce(auth.jwt() -> 'app_metadata' ->> 'atlas_reviewer', 'false') <> 'true' then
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
      case v_report.source_type
        when 'institutional_record' then 'institutionally_verified'::public.record_evidence_class
        when 'document' then 'historically_documented'::public.record_evidence_class
        when 'historical_source' then 'historically_documented'::public.record_evidence_class
        else 'self_confirmed'::public.record_evidence_class
      end,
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
revoke all on function public.review_death_report(uuid,text,text) from public, anon;
grant execute on function public.review_death_report(uuid,text,text) to authenticated, service_role;

comment on table public.death_reports is
  'Private third-party death reports. Submission is not verification; only authorised review can change a subject life status.';
