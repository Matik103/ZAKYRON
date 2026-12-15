-- External demographic reference snapshots. This dataset is deliberately
-- separate from private life_events and public_atlas_aggregates.
create table if not exists public.atlas_demographic_observations (
  country_code text not null check (country_code ~ '^[A-Z]{3}$'),
  indicator_code text not null check (indicator_code in ('SP.POP.TOTL','SP.DYN.CBRT.IN','SP.DYN.CDRT.IN')),
  period_year integer not null check (period_year between 1990 and 2025),
  value double precision not null,
  provider text not null default 'World Bank',
  dataset text not null default 'World Development Indicators',
  unit text not null,
  indicator_label text not null,
  provider_updated_at date,
  retrieved_at timestamptz not null default now(),
  primary key (country_code, indicator_code, period_year)
);
create index if not exists atlas_demographic_observations_country_year_idx
  on public.atlas_demographic_observations(country_code, period_year);

create table if not exists public.atlas_demographic_sync_state (
  country_code text primary key check (country_code ~ '^[A-Z]{3}$'),
  fetched_at timestamptz not null,
  provider_updated_at date,
  observation_count integer not null default 0 check (observation_count >= 0)
);

alter table public.atlas_demographic_observations enable row level security;
alter table public.atlas_demographic_sync_state enable row level security;
revoke all on public.atlas_demographic_observations from public, anon, authenticated;
revoke all on public.atlas_demographic_sync_state from public, anon, authenticated;
grant all on public.atlas_demographic_observations to service_role;
grant all on public.atlas_demographic_sync_state to service_role;

comment on table public.atlas_demographic_observations is
  'Cached external World Bank WDI country observations; separate from ZAKYRON archive events.';
comment on table public.atlas_demographic_sync_state is
  'Refresh metadata for external demographic snapshots; never contains personal archive data.';
