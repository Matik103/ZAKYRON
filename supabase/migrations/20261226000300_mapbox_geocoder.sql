-- Allow private coordinates returned by Mapbox place search.
-- Geoapify remains an allowed fallback provider. IPinfo is not a geocoder
-- for typed archive places and is not added to this allowlist.

alter table public.life_events drop constraint if exists life_events_geocoder_allowlist;
alter table public.life_events
  add constraint life_events_geocoder_allowlist
  check (geocoding_provider is null or geocoding_provider in ('geoapify', 'mapbox', 'manual'));

alter table public.death_reports drop constraint if exists death_reports_geocoder_allowlist;
alter table public.death_reports
  add constraint death_reports_geocoder_allowlist
  check (geocoding_provider is null or geocoding_provider in ('geoapify', 'mapbox', 'manual'));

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
     or (p_geocoding_provider is not null and p_geocoding_provider not in ('geoapify','mapbox','manual'))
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

  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  delete from public.death_report_attempts where attempted_at < now() - interval '24 hours';
  insert into public.death_report_attempts(reporter_user_id) values (auth.uid());
  select count(*) into v_recent_count
  from public.death_report_attempts
  where reporter_user_id = auth.uid()
    and attempted_at > now() - interval '24 hours';
  if v_recent_count > 10 then
    return 'The daily report limit has been reached. Please try again later.';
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

create or replace function public.submit_death_report_with_media(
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
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record_id uuid;
  v_owner_id uuid;
  v_report_id uuid;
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
     or (p_geocoding_provider is not null and p_geocoding_provider not in ('geoapify','mapbox','manual'))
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

  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  delete from public.death_report_attempts where attempted_at < now() - interval '24 hours';
  insert into public.death_report_attempts(reporter_user_id) values (auth.uid());
  select count(*) into v_recent_count
  from public.death_report_attempts
  where reporter_user_id = auth.uid()
    and attempted_at > now() - interval '24 hours';
  if v_recent_count > 10 then
    raise exception 'The daily report limit has been reached. Please try again later.';
  end if;

  select id, owner_user_id into v_record_id, v_owner_id
  from public.human_records
  where record_code = p_record_code
    and life_status = 'living';

  -- A null result deliberately gives the same response for unknown, inactive,
  -- and self-owned codes so this RPC does not expose record existence.
  if v_record_id is null or v_owner_id = auth.uid() then
    return null;
  end if;

  insert into public.death_reports (
    target_record_id, reported_by, relationship_label, occurred_on, date_precision,
    place_label, location_precision, location_latitude, location_longitude,
    geocoding_provider, source_type, source_description, evidence_reference
  ) values (
    v_record_id, auth.uid(), trim(p_relationship_label), p_occurred_on, p_date_precision,
    nullif(trim(p_place_label), ''), p_location_precision, p_location_latitude, p_location_longitude,
    p_geocoding_provider, p_source_type, trim(p_source_description), nullif(trim(p_evidence_reference), '')
  ) returning id into v_report_id;

  return v_report_id;
end;
$$;
revoke all on function public.submit_death_report_with_media(uuid,text,date,text,text,text,double precision,double precision,text,text,text,text) from public, anon;
grant execute on function public.submit_death_report_with_media(uuid,text,date,text,text,text,double precision,double precision,text,text,text,text) to authenticated;
