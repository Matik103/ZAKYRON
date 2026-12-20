-- Private user-submitted media for the Human Archive and Human Perspectives.
-- Files remain private in Storage; this table contains metadata and ownership links only.

update storage.buckets
set public = false,
    file_size_limit = 52428800,
    allowed_mime_types = array[
      'image/jpeg','image/png','image/webp','image/heic','image/heif',
      'video/mp4','video/quicktime','video/webm',
      'audio/mpeg','audio/mp4','audio/wav','audio/x-wav','audio/webm','audio/ogg',
      'application/pdf'
    ]
where id = 'human-archive-private';

create table public.archive_media_attachments (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  parent_type text not null check (parent_type in (
    'human_record','life_event','evidence_item','death_report','perspective_contribution','correction_request'
  )),
  parent_id uuid not null,
  storage_object_path text not null unique,
  original_name text not null check (char_length(original_name) between 1 and 240),
  mime_type text not null check (mime_type in (
    'image/jpeg','image/png','image/webp','image/heic','image/heif',
    'video/mp4','video/quicktime','video/webm',
    'audio/mpeg','audio/mp4','audio/wav','audio/x-wav','audio/webm',
    'application/pdf'
  )),
  byte_size bigint not null check (byte_size > 0 and byte_size <= 52428800),
  created_at timestamptz not null default now(),
  constraint archive_media_owner_path check (
    split_part(storage_object_path, '/', 1) = owner_user_id::text
  )
);
create index archive_media_parent_idx
  on public.archive_media_attachments(parent_type, parent_id, created_at);
create index archive_media_owner_idx
  on public.archive_media_attachments(owner_user_id, created_at desc);

alter table public.archive_media_attachments enable row level security;
revoke all on public.archive_media_attachments from public, anon, authenticated;
grant select, insert, delete on public.archive_media_attachments to authenticated;

create policy "Owners read their archive media metadata"
on public.archive_media_attachments for select to authenticated
using (
  owner_user_id = (select auth.uid())
  and (
    (parent_type = 'human_record' and exists (
      select 1 from public.human_records r where r.id = parent_id and r.owner_user_id = (select auth.uid())
    ))
    or (parent_type = 'life_event' and exists (
      select 1 from public.life_events e join public.human_records r on r.id = e.record_id
      where e.id = parent_id and r.owner_user_id = (select auth.uid())
    ))
    or (parent_type = 'evidence_item' and exists (
      select 1 from public.evidence_items e join public.human_records r on r.id = e.record_id
      where e.id = parent_id and r.owner_user_id = (select auth.uid())
    ))
    or (parent_type = 'death_report' and exists (
      select 1 from public.death_reports d where d.id = parent_id and d.reported_by = (select auth.uid())
    ))
    or (parent_type = 'perspective_contribution' and exists (
      select 1 from public.perspective_contributions p where p.id = parent_id and p.owner_user_id = (select auth.uid())
    ))
    or (parent_type = 'correction_request' and exists (
      select 1 from public.correction_requests c where c.id = parent_id and c.requested_by = (select auth.uid())
    ))
  )
);

create policy "Atlas reviewers read submitted evidence media metadata"
on public.archive_media_attachments for select to authenticated
using (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'atlas_reviewer', 'false') = 'true'
  and (
    (parent_type = 'death_report' and exists (
      select 1 from public.death_reports d where d.id = parent_id
    ))
    or (parent_type = 'evidence_item' and exists (
      select 1 from public.evidence_items e
      join public.life_events le on le.id = e.life_event_id
      where e.id = parent_id and le.event_type in ('birth','death_report')
    ))
  )
);

create policy "Moderators read public perspective submissions"
on public.perspective_contributions for select to authenticated
using (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'zakyron_moderator', 'false') = 'true'
  and visibility = 'public'
  and moderation_status in ('pending_review','published','returned')
);

create policy "Perspective moderators read submitted media metadata"
on public.archive_media_attachments for select to authenticated
using (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'zakyron_moderator', 'false') = 'true'
  and parent_type = 'perspective_contribution'
  and exists (
    select 1 from public.perspective_contributions p
    where p.id = parent_id
      and p.visibility = 'public'
      and p.moderation_status in ('pending_review','published','returned')
  )
);

create policy "Owners attach media to their own archive submissions"
on public.archive_media_attachments for insert to authenticated
with check (
  owner_user_id = (select auth.uid())
  and split_part(storage_object_path, '/', 1) = (select auth.uid())::text
  and (
    (parent_type = 'human_record' and exists (
      select 1 from public.human_records r where r.id = parent_id and r.owner_user_id = (select auth.uid())
    ))
    or (parent_type = 'life_event' and exists (
      select 1 from public.life_events e join public.human_records r on r.id = e.record_id
      where e.id = parent_id and r.owner_user_id = (select auth.uid())
    ))
    or (parent_type = 'evidence_item' and exists (
      select 1 from public.evidence_items e join public.human_records r on r.id = e.record_id
      where e.id = parent_id and r.owner_user_id = (select auth.uid())
    ))
    or (parent_type = 'death_report' and exists (
      select 1 from public.death_reports d where d.id = parent_id and d.reported_by = (select auth.uid())
    ))
    or (parent_type = 'perspective_contribution' and exists (
      select 1 from public.perspective_contributions p where p.id = parent_id and p.owner_user_id = (select auth.uid())
    ))
    or (parent_type = 'correction_request' and exists (
      select 1 from public.correction_requests c where c.id = parent_id and c.requested_by = (select auth.uid())
    ))
  )
);

create policy "Owners remove their own archive media metadata"
on public.archive_media_attachments for delete to authenticated
using (
  owner_user_id = (select auth.uid())
  and split_part(storage_object_path, '/', 1) = (select auth.uid())::text
);

-- Storage paths are user-scoped. Files are never public and never writable
-- across account boundaries. Signed URLs are issued only after server auth.
drop policy if exists "Archive media owner uploads" on storage.objects;
create policy "Archive media owner uploads"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'human-archive-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Archive media owner reads" on storage.objects;
create policy "Archive media owner reads"
on storage.objects for select to authenticated
using (
  bucket_id = 'human-archive-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Archive reviewers read submitted media"
on storage.objects for select to authenticated
using (
  bucket_id = 'human-archive-private'
  and exists (
    select 1 from public.archive_media_attachments a
    where a.storage_object_path = storage.objects.name
      and (
        (
          coalesce(auth.jwt() -> 'app_metadata' ->> 'atlas_reviewer', 'false') = 'true'
          and (
            a.parent_type = 'death_report'
            or (a.parent_type = 'evidence_item' and exists (
              select 1 from public.evidence_items e
              join public.life_events le on le.id = e.life_event_id
              where e.id = a.parent_id and le.event_type in ('birth','death_report')
            ))
          )
        )
        or (
          coalesce(auth.jwt() -> 'app_metadata' ->> 'zakyron_moderator', 'false') = 'true'
          and a.parent_type = 'perspective_contribution'
          and exists (
            select 1 from public.perspective_contributions p
            where p.id = a.parent_id
              and p.visibility = 'public'
              and p.moderation_status in ('pending_review','published','returned')
          )
        )
      )
  )
);

drop policy if exists "Archive media owner deletes" on storage.objects;
create policy "Archive media owner deletes"
on storage.objects for delete to authenticated
using (
  bucket_id = 'human-archive-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- Return a report id so its private media can be attached without a race-prone
-- "latest report" lookup. This keeps the old RPC available to any older client.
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

comment on table public.archive_media_attachments is
  'Private media metadata for user-owned archive records, events, evidence, death reports, and Human Perspectives contributions. Storage objects remain private.';
