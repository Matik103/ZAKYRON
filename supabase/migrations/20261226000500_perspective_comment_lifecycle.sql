-- Authors may edit or delete only their own comments.
-- Editing a published comment returns it to human review and keeps a private revision.
-- Public readers never receive commenter account identifiers.

create table if not exists public.perspective_comment_revisions (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid,
  previous_body text not null check (char_length(btrim(previous_body)) between 2 and 5000),
  created_at timestamptz not null default now()
);

create index if not exists perspective_comment_revisions_comment_idx
  on public.perspective_comment_revisions(comment_id, created_at desc);

alter table public.perspective_comment_revisions enable row level security;
revoke all on public.perspective_comment_revisions from public, anon, authenticated;
grant select on public.perspective_comment_revisions to authenticated;

create or replace function public.is_own_perspective_comment(p_comment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.perspective_comments c
    where c.id = p_comment_id
      and c.author_user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_own_perspective_comment(uuid) from public, anon;
grant execute on function public.is_own_perspective_comment(uuid) to authenticated;

create policy "Authors read revisions of their own comments"
on public.perspective_comment_revisions for select to authenticated
using (
  comment_id is not null
  and public.is_own_perspective_comment(comment_id)
);

drop policy if exists "Contributors read moderation history for their records" on public.perspective_moderation_events;
create policy "Contributors read moderation history for their records"
on public.perspective_moderation_events for select to authenticated
using (
  exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id and p.owner_user_id = (select auth.uid())
  )
  or (
    comment_id is not null
    and public.is_own_perspective_comment(comment_id)
  )
);

create policy "Moderators read comment revisions"
on public.perspective_comment_revisions for select to authenticated
using (public.is_zakyron_moderator());

revoke select on public.perspective_comments from anon, authenticated;
grant select (
  id, contribution_id, parent_comment_id, body, created_at, updated_at, moderation_status
) on public.perspective_comments to anon, authenticated;
grant select (moderation_reason) on public.perspective_comments to authenticated;

create or replace function public.own_perspective_comments(p_contribution_id uuid)
returns table (
  id uuid,
  parent_comment_id uuid,
  body text,
  created_at timestamptz,
  moderation_status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.parent_comment_id, c.body, c.created_at, c.moderation_status
  from public.perspective_comments c
  where c.contribution_id = p_contribution_id
    and c.author_user_id = (select auth.uid())
    and c.moderation_status in ('pending_review', 'published')
  order by c.created_at asc
  limit 200;
$$;

revoke all on function public.own_perspective_comments(uuid) from public, anon;
grant execute on function public.own_perspective_comments(uuid) to authenticated;

create or replace function public.protect_perspective_comment_writes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  moderator boolean := public.is_zakyron_moderator();
  parent_ok boolean;
  discussion_open boolean;
begin
  if tg_op = 'INSERT' then
    if actor is not null then
      new.author_user_id := actor;
      new.moderation_status := 'pending_review';
      new.moderation_reason := null;
    end if;
    select p.discussion_status = 'open' into discussion_open
    from public.perspective_contributions p
    where p.id = new.contribution_id
      and p.visibility = 'public'
      and p.moderation_status = 'published';
    if discussion_open is not true then
      raise exception 'Comments are allowed only on published contributions with an open discussion';
    end if;
    if new.parent_comment_id is not null then
      select exists (
        select 1 from public.perspective_comments parent
        where parent.id = new.parent_comment_id
          and parent.contribution_id = new.contribution_id
          and parent.parent_comment_id is null
          and parent.moderation_status = 'published'
      ) into parent_ok;
      if not parent_ok then
        raise exception 'Replies must stay on the same published contribution and one level deep';
      end if;
    end if;
    return new;
  end if;

  if actor is null then
    return new;
  end if;

  if new.contribution_id is distinct from old.contribution_id
     or new.author_user_id is distinct from old.author_user_id
     or new.parent_comment_id is distinct from old.parent_comment_id then
    raise exception 'Comment identity and thread cannot be changed';
  end if;

  if moderator then
    if new.moderation_status is distinct from old.moderation_status
       and char_length(btrim(coalesce(new.moderation_reason, ''))) < 3 then
      raise exception 'A moderation reason is required';
    end if;
    return new;
  end if;

  if actor is distinct from old.author_user_id then
    raise exception 'Only the comment author or a moderator can change this comment';
  end if;

  if old.moderation_status not in ('pending_review', 'published') then
    raise exception 'Only the author can edit a pending or published comment';
  end if;

  select p.discussion_status = 'open' into discussion_open
  from public.perspective_contributions p
  where p.id = old.contribution_id
    and p.visibility = 'public'
    and p.moderation_status = 'published';
  if discussion_open is not true then
    raise exception 'This discussion is closed to new responses';
  end if;

  if new.moderation_reason is distinct from old.moderation_reason then
    raise exception 'Moderation reasons are controlled by review';
  end if;

  if new.body is distinct from old.body then
    insert into public.perspective_comment_revisions (comment_id, previous_body)
    values (old.id, old.body);
  end if;

  new.moderation_status := 'pending_review';
  new.moderation_reason := null;
  new.updated_at := now();
  return new;
end;
$$;

drop policy if exists "Comment authors edit own pending comments" on public.perspective_comments;
drop policy if exists "Comment authors edit own comments" on public.perspective_comments;
create policy "Comment authors edit own comments"
on public.perspective_comments for update to authenticated
using (
  author_user_id = (select auth.uid())
  and moderation_status in ('pending_review', 'published')
)
with check (
  author_user_id = (select auth.uid())
  and moderation_status = 'pending_review'
);

create or replace function public.protect_perspective_comment_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  if actor is null then
    return old;
  end if;
  -- Contribution deletion cascades comments after the parent row is already gone.
  if not exists (
    select 1 from public.perspective_contributions p where p.id = old.contribution_id
  ) then
    insert into public.perspective_comment_revisions (comment_id, previous_body)
    values (old.id, old.body);
    return old;
  end if;
  if not public.is_zakyron_moderator() and old.author_user_id is distinct from actor then
    raise exception 'Only the comment author or a moderator can delete this comment';
  end if;
  insert into public.perspective_comment_revisions (comment_id, previous_body)
  values (old.id, old.body);
  return old;
end;
$$;

drop trigger if exists perspective_comments_protect_delete on public.perspective_comments;
create trigger perspective_comments_protect_delete
before delete on public.perspective_comments
for each row execute function public.protect_perspective_comment_delete();

revoke all on function public.protect_perspective_comment_delete() from public, anon, authenticated;

comment on table public.perspective_comment_revisions is
  'Private previous wording of edited or deleted comments. Not shown on public discussion pages.';
