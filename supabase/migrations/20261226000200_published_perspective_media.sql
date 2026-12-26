-- Media attached to a published Human Perspectives contribution is part of
-- that public contribution. Pending, returned, and private attachments stay closed.

create or replace function public.is_published_perspective_media_object(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.archive_media_attachments a
    join public.perspective_contributions p on p.id = a.parent_id
    where a.storage_object_path = p_name
      and a.parent_type = 'perspective_contribution'
      and a.scan_status = 'content_checked'
      and p.visibility = 'public'
      and p.moderation_status = 'published'
  );
$$;

revoke all on function public.is_published_perspective_media_object(text) from public;
grant execute on function public.is_published_perspective_media_object(text) to anon, authenticated;

create or replace function public.published_perspective_media(p_parent_ids uuid[])
returns table (
  id uuid,
  parent_id uuid,
  original_name text,
  mime_type text,
  byte_size bigint,
  storage_object_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    a.id,
    a.parent_id,
    a.original_name,
    a.mime_type,
    a.byte_size,
    a.storage_object_path
  from public.archive_media_attachments a
  join public.perspective_contributions p on p.id = a.parent_id
  where p_parent_ids is not null
    and cardinality(p_parent_ids) between 1 and 50
    and a.parent_id = any (p_parent_ids)
    and a.parent_type = 'perspective_contribution'
    and a.scan_status = 'content_checked'
    and p.visibility = 'public'
    and p.moderation_status = 'published'
  order by a.created_at, a.id;
$$;

revoke all on function public.published_perspective_media(uuid[]) from public;
grant execute on function public.published_perspective_media(uuid[]) to anon, authenticated;

drop policy if exists "Public readers read published perspective media" on storage.objects;
create policy "Public readers read published perspective media"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'human-archive-private'
  and public.is_published_perspective_media_object(name)
);
