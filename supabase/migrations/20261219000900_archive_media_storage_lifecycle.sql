-- Complete private media storage: bucket provisioning, content checks,
-- overwrite denial, and attachment lifecycle cleanup.
-- Safe to apply after 20261219000800. Does not make the bucket public.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'human-archive-private',
  'human-archive-private',
  false,
  52428800,
  array[
    'image/jpeg','image/png','image/webp','image/heic','image/heif',
    'video/mp4','video/quicktime','video/webm',
    'audio/mpeg','audio/mp4','audio/wav','audio/x-wav','audio/webm','audio/ogg',
    'application/pdf'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

alter table public.archive_media_attachments
  drop constraint if exists archive_media_attachments_mime_type_check;

alter table public.archive_media_attachments
  add constraint archive_media_attachments_mime_type_check
  check (mime_type in (
    'image/jpeg','image/png','image/webp','image/heic','image/heif',
    'video/mp4','video/quicktime','video/webm',
    'audio/mpeg','audio/mp4','audio/wav','audio/x-wav','audio/webm','audio/ogg',
    'application/pdf'
  ));

alter table public.archive_media_attachments
  add column if not exists checksum_sha256 text,
  add column if not exists scan_status text not null default 'pending';

alter table public.archive_media_attachments
  drop constraint if exists archive_media_attachments_checksum_sha256_check;
alter table public.archive_media_attachments
  add constraint archive_media_attachments_checksum_sha256_check
  check (checksum_sha256 is null or checksum_sha256 ~ '^[0-9a-f]{64}$');

alter table public.archive_media_attachments
  drop constraint if exists archive_media_attachments_scan_status_check;
alter table public.archive_media_attachments
  add constraint archive_media_attachments_scan_status_check
  check (scan_status in ('pending','content_checked','rejected'));

alter table public.archive_media_attachments
  drop constraint if exists archive_media_path_shape;
alter table public.archive_media_attachments
  add constraint archive_media_path_shape
  check (
    storage_object_path ~ ('^' || owner_user_id::text || '/' || parent_type || '/[0-9a-f-]{36}\.[a-z0-9]{1,8}$')
  );

create or replace function public.archive_media_object_exists(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from storage.objects o
    where o.bucket_id = 'human-archive-private'
      and o.name = p_path
      and (storage.foldername(o.name))[1] = (select auth.uid())::text
  );
$$;
revoke all on function public.archive_media_object_exists(text) from public, anon;
grant execute on function public.archive_media_object_exists(text) to authenticated, service_role;

drop policy if exists "Owners attach media to their own archive submissions" on public.archive_media_attachments;
create policy "Owners attach media to their own archive submissions"
on public.archive_media_attachments for insert to authenticated
with check (
  owner_user_id = (select auth.uid())
  and split_part(storage_object_path, '/', 1) = (select auth.uid())::text
  and split_part(storage_object_path, '/', 2) = parent_type
  and checksum_sha256 ~ '^[0-9a-f]{64}$'
  and scan_status = 'content_checked'
  and public.archive_media_object_exists(storage_object_path)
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

drop policy if exists "Atlas reviewers read submitted evidence media metadata" on public.archive_media_attachments;
create policy "Atlas reviewers read submitted evidence media metadata"
on public.archive_media_attachments for select to authenticated
using (
  scan_status = 'content_checked'
  and coalesce(auth.jwt() -> 'app_metadata' ->> 'atlas_reviewer', 'false') = 'true'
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

drop policy if exists "Perspective moderators read submitted media metadata" on public.archive_media_attachments;
create policy "Perspective moderators read submitted media metadata"
on public.archive_media_attachments for select to authenticated
using (
  scan_status = 'content_checked'
  and coalesce(auth.jwt() -> 'app_metadata' ->> 'zakyron_moderator', 'false') = 'true'
  and parent_type = 'perspective_contribution'
  and exists (
    select 1 from public.perspective_contributions p
    where p.id = parent_id
      and p.visibility = 'public'
      and p.moderation_status in ('pending_review','published','returned')
  )
);

drop policy if exists "Archive media owner uploads" on storage.objects;
create policy "Archive media owner uploads"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'human-archive-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (storage.foldername(name))[2] in (
    'human_record','life_event','evidence_item','death_report','perspective_contribution','correction_request'
  )
);

drop policy if exists "Archive media owner reads" on storage.objects;
create policy "Archive media owner reads"
on storage.objects for select to authenticated
using (
  bucket_id = 'human-archive-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Archive media owner updates" on storage.objects;
create policy "Archive media owner updates"
on storage.objects for update to authenticated
using (false)
with check (false);

drop policy if exists "Archive media owner deletes" on storage.objects;
create policy "Archive media owner deletes"
on storage.objects for delete to authenticated
using (
  bucket_id = 'human-archive-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and not exists (
    select 1 from public.archive_media_attachments a
    where a.storage_object_path = storage.objects.name
  )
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

create or replace function public.delete_archive_media_object(p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('storage.allow_delete_query', 'true', true);
  delete from storage.objects
  where bucket_id = 'human-archive-private'
    and name = p_path;
end;
$$;
revoke all on function public.delete_archive_media_object(text) from public, anon, authenticated;

create or replace function public.release_archive_media_for_parent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parent_type text;
  v_path text;
begin
  v_parent_type := case tg_table_name
    when 'human_records' then 'human_record'
    when 'life_events' then 'life_event'
    when 'evidence_items' then 'evidence_item'
    when 'death_reports' then 'death_report'
    when 'perspective_contributions' then 'perspective_contribution'
    when 'correction_requests' then 'correction_request'
    else null
  end;
  if v_parent_type is null then
    return old;
  end if;

  for v_path in
    delete from public.archive_media_attachments
    where parent_type = v_parent_type
      and parent_id = old.id
    returning storage_object_path
  loop
    perform public.delete_archive_media_object(v_path);
  end loop;
  return old;
end;
$$;
revoke all on function public.release_archive_media_for_parent() from public, anon, authenticated;

drop trigger if exists human_records_release_media on public.human_records;
create trigger human_records_release_media
before delete on public.human_records
for each row execute function public.release_archive_media_for_parent();

drop trigger if exists life_events_release_media on public.life_events;
create trigger life_events_release_media
before delete on public.life_events
for each row execute function public.release_archive_media_for_parent();

drop trigger if exists evidence_items_release_media on public.evidence_items;
create trigger evidence_items_release_media
before delete on public.evidence_items
for each row execute function public.release_archive_media_for_parent();

drop trigger if exists death_reports_release_media on public.death_reports;
create trigger death_reports_release_media
before delete on public.death_reports
for each row execute function public.release_archive_media_for_parent();

drop trigger if exists perspective_contributions_release_media on public.perspective_contributions;
create trigger perspective_contributions_release_media
before delete on public.perspective_contributions
for each row execute function public.release_archive_media_for_parent();

drop trigger if exists correction_requests_release_media on public.correction_requests;
create trigger correction_requests_release_media
before delete on public.correction_requests
for each row execute function public.release_archive_media_for_parent();

create or replace function public.release_archive_media_object_after_detach()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.delete_archive_media_object(old.storage_object_path);
  return old;
end;
$$;
revoke all on function public.release_archive_media_object_after_detach() from public, anon, authenticated;

drop trigger if exists archive_media_release_object on public.archive_media_attachments;
create trigger archive_media_release_object
after delete on public.archive_media_attachments
for each row execute function public.release_archive_media_object_after_detach();

create or replace function public.withdraw_perspective_media()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
begin
  if new.moderation_status in ('hidden','removed')
     and old.moderation_status is distinct from new.moderation_status then
    for v_path in
      delete from public.archive_media_attachments
      where parent_type = 'perspective_contribution'
        and parent_id = new.id
      returning storage_object_path
    loop
      perform public.delete_archive_media_object(v_path);
    end loop;
  end if;
  return new;
end;
$$;
revoke all on function public.withdraw_perspective_media() from public, anon, authenticated;

drop trigger if exists perspective_contributions_withdraw_media on public.perspective_contributions;
create trigger perspective_contributions_withdraw_media
after update of moderation_status on public.perspective_contributions
for each row execute function public.withdraw_perspective_media();

-- Reviewed account deletion can purge remaining private media. A submitted
-- rights request does not call this function and does not erase objects.
create or replace function public.purge_owner_archive_media(p_owner uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
  v_count integer := 0;
begin
  if p_owner is null then
    raise exception 'An owner is required';
  end if;
  for v_path in
    delete from public.archive_media_attachments
    where owner_user_id = p_owner
    returning storage_object_path
  loop
    perform public.delete_archive_media_object(v_path);
    v_count := v_count + 1;
  end loop;
  for v_path in
    select o.name
    from storage.objects o
    where o.bucket_id = 'human-archive-private'
      and (storage.foldername(o.name))[1] = p_owner::text
  loop
    perform public.delete_archive_media_object(v_path);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.purge_owner_archive_media(uuid) from public, anon, authenticated;
grant execute on function public.purge_owner_archive_media(uuid) to service_role;

create or replace function public.cleanup_abandoned_archive_media(p_owner uuid, p_max_age interval default interval '24 hours')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
  v_count integer := 0;
begin
  if p_owner is null or p_owner <> auth.uid() then
    raise exception 'Owners can clean up only their own abandoned uploads';
  end if;
  for v_path in
    select o.name
    from storage.objects o
    where o.bucket_id = 'human-archive-private'
      and (storage.foldername(o.name))[1] = p_owner::text
      and o.created_at < now() - p_max_age
      and not exists (
        select 1 from public.archive_media_attachments a
        where a.storage_object_path = o.name
      )
  loop
    perform public.delete_archive_media_object(v_path);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.cleanup_abandoned_archive_media(uuid, interval) from public, anon;
grant execute on function public.cleanup_abandoned_archive_media(uuid, interval) to authenticated;

-- 008 granted the media death-report RPC with an incomplete argument list.
revoke all on function public.submit_death_report_with_media(uuid,text,date,text,text,text,double precision,double precision,text,text,text,text) from public, anon;
grant execute on function public.submit_death_report_with_media(uuid,text,date,text,text,text,double precision,double precision,text,text,text,text) to authenticated;

comment on column public.archive_media_attachments.checksum_sha256 is
  'SHA-256 of the stored object, verified on the server before the attachment is recorded.';
comment on column public.archive_media_attachments.scan_status is
  'content_checked means MIME, size, checksum, and executable-signature checks passed. A dedicated malware engine is not part of this migration.';
comment on function public.purge_owner_archive_media(uuid) is
  'Service-role cleanup for a completed archive deletion. Submitting a rights request does not erase media.';
