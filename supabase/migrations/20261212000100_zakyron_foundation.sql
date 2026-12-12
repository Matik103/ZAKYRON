-- ZAKYRON foundational schema v1
-- This migration creates the minimum protected foundation. It does not establish
-- legal authority to collect personal/health data. Do not load real records until
-- jurisdiction, privacy, threat-model, retention, and independent review gates pass.

create extension if not exists pgcrypto with schema extensions;

create type public.record_evidence_class as enum (
  'provisional', 'self_confirmed', 'institutionally_verified', 'historically_documented'
);
create type public.life_status as enum (
  'living', 'death_reported', 'death_verified', 'historical'
);
create type public.archive_item_kind as enum (
  'story', 'document', 'photograph', 'audio', 'video', 'other'
);
create type public.archive_visibility as enum ('private', 'selected_people');
create type public.consent_purpose as enum (
  'archive', 'family_access', 'health_data', 'research', 'media',
  'legacy_preserve', 'legacy_remember', 'legacy_interact'
);
create type public.consent_decision as enum ('granted', 'withdrawn');
create type public.inquiry_status as enum ('new', 'reviewing', 'responded', 'closed');

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_language_format check (preferred_language ~ '^[a-z]{2,3}(-[A-Z]{2})?$')
);
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

create table public.human_records (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  record_code uuid not null unique default gen_random_uuid(),
  display_name text,
  birth_date date,
  birth_date_precision text not null default 'unknown'
    check (birth_date_precision in ('day','month','year','approximate','unknown')),
  birth_place_label text,
  life_status public.life_status not null default 'living',
  evidence_class public.record_evidence_class not null default 'provisional',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint human_records_birth_date_not_future check (birth_date is null or birth_date <= current_date)
);
create index human_records_owner_idx on public.human_records(owner_user_id);
create trigger human_records_updated_at before update on public.human_records
for each row execute function public.set_updated_at();

create table public.record_relationships (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.human_records(id) on delete cascade,
  related_record_id uuid references public.human_records(id) on delete restrict,
  relationship_label text not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint record_relationships_not_self check (related_record_id is null or related_record_id <> record_id)
);
create index record_relationships_record_idx on public.record_relationships(record_id);

create table public.life_events (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.human_records(id) on delete cascade,
  event_type text not null,
  title text not null,
  description text,
  occurred_on date,
  date_precision text not null default 'unknown'
    check (date_precision in ('day','month','year','approximate','unknown')),
  place_label text,
  visibility public.archive_visibility not null default 'private',
  evidence_class public.record_evidence_class not null default 'self_confirmed',
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index life_events_record_date_idx on public.life_events(record_id, occurred_on);
create trigger life_events_updated_at before update on public.life_events
for each row execute function public.set_updated_at();

create table public.evidence_items (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.human_records(id) on delete cascade,
  life_event_id uuid references public.life_events(id) on delete cascade,
  source_type text not null,
  source_description text not null,
  evidence_reference text,
  submitted_by uuid not null references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  review_outcome text,
  created_at timestamptz not null default now()
);
create index evidence_items_record_idx on public.evidence_items(record_id);

create table public.archive_items (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.human_records(id) on delete cascade,
  kind public.archive_item_kind not null,
  title text not null,
  description text,
  storage_object_path text not null,
  mime_type text,
  byte_size bigint,
  checksum_sha256 text,
  visibility public.archive_visibility not null default 'private',
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint archive_items_byte_size_nonnegative check (byte_size is null or byte_size >= 0)
);
create index archive_items_record_idx on public.archive_items(record_id);
create trigger archive_items_updated_at before update on public.archive_items
for each row execute function public.set_updated_at();

create table public.consent_grants (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.human_records(id) on delete cascade,
  purpose public.consent_purpose not null,
  decision public.consent_decision not null,
  policy_version text not null,
  explanation_version text not null,
  granted_by uuid not null references auth.users(id) on delete restrict,
  decided_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  context jsonb not null default '{}'::jsonb
);
create index consent_grants_record_purpose_idx on public.consent_grants(record_id, purpose, decided_at desc);

create table public.correction_requests (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.human_records(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete restrict,
  subject_type text not null,
  subject_id uuid,
  reason text not null,
  proposed_correction jsonb not null default '{}'::jsonb,
  status text not null default 'submitted'
    check (status in ('submitted','under_review','accepted','declined','withdrawn')),
  resolution_note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index correction_requests_record_idx on public.correction_requests(record_id, created_at desc);

create table public.research_access_requests (
  id uuid primary key default gen_random_uuid(),
  applicant_user_id uuid not null references auth.users(id) on delete restrict,
  institution text not null,
  project_title text not null,
  purpose text not null,
  requested_data_scope jsonb not null,
  status text not null default 'submitted'
    check (status in ('submitted','under_review','approved','declined','expired','revoked')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  expires_at timestamptz
);
create index research_access_applicant_idx on public.research_access_requests(applicant_user_id);

create table public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  organisation text,
  inquiry_type text not null,
  message text not null,
  status public.inquiry_status not null default 'new',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  internal_note text,
  constraint contact_name_length check (char_length(full_name) between 2 and 120),
  constraint contact_email_length check (char_length(email) between 5 and 254),
  constraint contact_message_length check (char_length(message) between 20 and 5000)
);

create table public.contact_rate_limits (
  bucket_hash text primary key,
  window_started_at timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now()
);

create or replace function public.consume_contact_rate_limit(
  p_bucket_hash text,
  p_limit integer default 5,
  p_window_seconds integer default 3600
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_bucket_hash is null or length(p_bucket_hash) < 32
     or p_limit < 1 or p_window_seconds < 1 then
    return false;
  end if;
  insert into public.contact_rate_limits(bucket_hash, window_started_at, request_count)
  values (p_bucket_hash, now(), 1)
  on conflict (bucket_hash) do update
    set request_count = case
      when public.contact_rate_limits.window_started_at < now() - make_interval(secs => p_window_seconds) then 1
      else public.contact_rate_limits.request_count + 1
    end,
    window_started_at = case
      when public.contact_rate_limits.window_started_at < now() - make_interval(secs => p_window_seconds) then now()
      else public.contact_rate_limits.window_started_at
    end,
    updated_at = now()
  returning request_count into v_count;
  return v_count <= p_limit;
end;
$$;

-- Private tables are inaccessible to anonymous visitors. No client-side policy
-- grants broad access; user policies are scoped through record ownership.
alter table public.profiles enable row level security;
alter table public.human_records enable row level security;
alter table public.record_relationships enable row level security;
alter table public.life_events enable row level security;
alter table public.evidence_items enable row level security;
alter table public.archive_items enable row level security;
alter table public.consent_grants enable row level security;
alter table public.correction_requests enable row level security;
alter table public.research_access_requests enable row level security;
alter table public.contact_inquiries enable row level security;
alter table public.contact_rate_limits enable row level security;

create policy "profile owner reads own profile" on public.profiles
for select to authenticated using (user_id = (select auth.uid()));
create policy "profile owner inserts own profile" on public.profiles
for insert to authenticated with check (user_id = (select auth.uid()));
create policy "profile owner updates own profile" on public.profiles
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "record owner reads own records" on public.human_records
for select to authenticated using (owner_user_id = (select auth.uid()));
create policy "record owner creates own records" on public.human_records
for insert to authenticated with check (owner_user_id = (select auth.uid()));
create policy "record owner updates own records" on public.human_records
for update to authenticated using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));

create policy "record owner manages relationships" on public.record_relationships
for all to authenticated
using (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())))
with check (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())));

create policy "record owner manages life events" on public.life_events
for all to authenticated
using (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())))
with check (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())));

create policy "record owner manages evidence" on public.evidence_items
for all to authenticated
using (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())))
with check (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())));

create policy "record owner manages archive items" on public.archive_items
for all to authenticated
using (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())))
with check (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())));

create policy "record owner reads consent history" on public.consent_grants
for select to authenticated
using (exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())));
create policy "record owner records consent decision" on public.consent_grants
for insert to authenticated
with check (granted_by = (select auth.uid()) and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())));

create policy "record owner manages correction requests" on public.correction_requests
for all to authenticated
using (requested_by = (select auth.uid()) and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())))
with check (requested_by = (select auth.uid()) and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())));

create policy "research applicant manages own requests" on public.research_access_requests
for select to authenticated using (applicant_user_id = (select auth.uid()));
create policy "research applicant submits own request" on public.research_access_requests
for insert to authenticated with check (applicant_user_id = (select auth.uid()));

-- No authenticated or anonymous policies for contact submissions, rate limits,
-- evidence review, or administrative inquiry handling. Service role only.
revoke all on public.contact_inquiries from anon, authenticated;
revoke all on public.contact_rate_limits from anon, authenticated;
revoke all on function public.consume_contact_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_contact_rate_limit(text, integer, integer) to service_role;

-- Storage bucket is private. Storage object policies are deliberately absent
-- until the authenticated upload flow and retention rules are implemented.
insert into storage.buckets (id, name, public, file_size_limit)
values ('human-archive-private', 'human-archive-private', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;
