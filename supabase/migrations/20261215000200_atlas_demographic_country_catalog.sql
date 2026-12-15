-- Country names and map positions for the saved World Bank reference.
-- These columns describe countries, not ZAKYRON person records.
alter table public.atlas_demographic_sync_state
  add column if not exists country_name text,
  add column if not exists region_name text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.atlas_demographic_sync_state
  drop constraint if exists atlas_demographic_sync_state_latitude_check;
alter table public.atlas_demographic_sync_state
  add constraint atlas_demographic_sync_state_latitude_check
  check (latitude is null or latitude between -90 and 90);

alter table public.atlas_demographic_sync_state
  drop constraint if exists atlas_demographic_sync_state_longitude_check;
alter table public.atlas_demographic_sync_state
  add constraint atlas_demographic_sync_state_longitude_check
  check (longitude is null or longitude between -180 and 180);

create index if not exists atlas_demographic_sync_state_name_idx
  on public.atlas_demographic_sync_state (country_name);
