-- Signed-in members post comments that appear in the discussion.
-- Inappropriate comments can be reported. Moderators can still hide or remove a comment.
-- Editing a published comment still returns it to review and keeps a private revision.

alter table public.perspective_comments
  alter column moderation_status set default 'published';

grant select (discussion_status) on public.perspective_contributions to anon, authenticated;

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
      new.moderation_status := 'published';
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

drop policy if exists "Authors submit comments for review" on public.perspective_comments;
drop policy if exists "Authors post comments" on public.perspective_comments;
create policy "Authors post comments"
on public.perspective_comments for insert to authenticated
with check (
  author_user_id = (select auth.uid())
  and moderation_status = 'published'
  and exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id
      and p.visibility = 'public'
      and p.moderation_status = 'published'
      and p.discussion_status = 'open'
  )
);

comment on policy "Authors post comments" on public.perspective_comments
is 'Signed-in members can post a comment on an open published discussion. Reports remain available for inappropriate comments.';
