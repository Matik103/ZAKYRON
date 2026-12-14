-- Human Atlas geography and privacy-protected public aggregates.
-- Individual coordinates remain in private life_events. Public clients can read
-- only coarse cells with at least 10 approved events in a calendar year.

create extension if not exists postgis with schema extensions;

alter table public.life_events
  add column if not exists location_kind text not null default 'event_place'
    check (location_kind in ('birthplace','deathplace','residence','event_place')),
  add column if not exists location_precision text not null default 'unknown'
    check (location_precision in ('exact','city','region','country','unknown')),
  add column if not exists location_label text,
  add column if not exists location_latitude double precision,
  add column if not exists location_longitude double precision,
  add column if not exists location_geog extensions.geography(Point,4326),
  add column if not exists geocoding_provider text,
  add column if not exists verification_status text not null default 'unreviewed'
    check (verification_status in ('unreviewed','reported','under_review','verified','rejected')),
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id),
  add column if not exists review_note text;

alter table public.life_events
  add constraint life_events_location_label_length
    check (location_label is null or char_length(location_label) <= 240),
  add constraint life_events_review_note_length
    check (review_note is null or char_length(review_note) <= 2000),
  add constraint life_events_geocoder_allowlist
    check (geocoding_provider is null or geocoding_provider in ('geoapify','manual')),
  add constraint life_events_location_coordinate_pair
    check ((location_latitude is null and location_longitude is null) or (location_latitude between -90 and 90 and location_longitude between -180 and 180));

create or replace function public.set_life_event_geography()
returns trigger language plpgsql set search_path = ''
as $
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
$;
drop trigger if exists life_events_set_geography on public.life_events;
create trigger life_events_set_geography
before insert or update of location_latitude, location_longitude on public.life_events
for each row execute function public.set_life_event_geography();
revoke all on function public.set_life_event_geography() from public, anon, authenticated;

create index if not exists life_events_location_geog_idx
  on public.life_events using gist (location_geog);
create index if not exists life_events_atlas_review_idx
  on public.life_events (verification_status, event_type, occurred_on)
  where location_geog is not null;

-- Authenticated owners may submit private, unreviewed events only. Review state
-- is immutable to normal users; only a trusted service-role review workflow can
-- change it. A death report never changes human_records.life_status.
create or replace function public.protect_life_event_review_fields()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if tg_op = 'INSERT' then
      if (new.verification_status <> 'unreviewed'
          and not (new.event_type = 'death_report' and new.verification_status = 'reported'))
         or new.reviewed_at is not null
         or new.reviewed_by is not null
         or new.review_note is not null then
        raise exception 'Event verification requires an authorised review process';
      end if;
    else
      if new.verification_status is distinct from old.verification_status
         or new.reviewed_at is distinct from old.reviewed_at
         or new.reviewed_by is distinct from old.reviewed_by
         or new.review_note is distinct from old.review_note then
        raise exception 'Event verification requires an authorised review process';
      end if;
    end if;
  end if;
  if new.event_type = 'death_report' and new.verification_status = 'verified'
     and new.reviewed_at is null then
    raise exception 'A verified death requires a recorded review';
  end if;
  return new;
end;
$$;
drop trigger if exists life_events_protect_review_fields on public.life_events;
create trigger life_events_protect_review_fields
before insert or update on public.life_events
for each row execute function public.protect_life_event_review_fields();
revoke all on function public.protect_life_event_review_fields() from public, anon, authenticated;

create table if not exists public.public_atlas_aggregates (
  id bigint generated always as identity primary key,
  cell_id text not null,
  event_type text not null check (event_type in ('birth','death_report')),
  period_year integer not null check (period_year between 1800 and 2200),
  event_count integer not null check (event_count >= 10),
  center_lat double precision not null check (center_lat between -90 and 90),
  center_lon double precision not null check (center_lon between -180 and 180),
  source_label text not null,
  methodology text not null,
  published_at timestamptz not null default now(),
  unique (cell_id, event_type, period_year)
);
alter table public.public_atlas_aggregates enable row level security;
drop policy if exists "public reads privacy protected atlas aggregates" on public.public_atlas_aggregates;
create policy "public reads privacy protected atlas aggregates"
  on public.public_atlas_aggregates for select to anon, authenticated using (true);
revoke all on public.public_atlas_aggregates from anon, authenticated;
grant select on public.public_atlas_aggregates to anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.public_atlas_aggregates from anon, authenticated;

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
     and coalesce(auth.jwt() -> 'app_metadata' ->> 'atlas_reviewer', 'false') <> 'true' then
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
    extensions.ST_Y(extensions.ST_Centroid(cell_geom)) + 0.5,
    extensions.ST_X(extensions.ST_Centroid(cell_geom)) + 0.5,
    'ZAKYRON reviewed archive events',
    'One-degree geographic cells; only reviewed events; minimum cell count 10; calendar-year grouping. No individual identifiers or exact coordinates are published.',
    now()
  from cells;

  get diagnostics v_rows = row_count;
  return v_rows;
end;
$$;
revoke all on function public.refresh_public_atlas_aggregates() from public, anon, authenticated;
grant execute on function public.refresh_public_atlas_aggregates() to service_role, authenticated;

do $
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'public_atlas_aggregates'
     ) then
    alter publication supabase_realtime add table public.public_atlas_aggregates;
  end if;
end;
$;

comment on column public.life_events.location_geog is
  'Private event geography. Never expose through public Atlas endpoints.';
comment on column public.life_events.verification_status is
  'Owner-submitted events remain unreviewed. Only authorised service-role review can verify.';
comment on table public.public_atlas_aggregates is
  'Public-safe, coarse geographic event aggregates. No individual-level rows.';
comment on function public.refresh_public_atlas_aggregates() is
  'Service-role-only materialisation of reviewed event counts into coarse one-degree cells; suppresses cells below 10.';
