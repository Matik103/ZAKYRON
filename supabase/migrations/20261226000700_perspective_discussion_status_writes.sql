-- Closing or reopening a discussion is not an edit of the published text.
-- Owners may change only the discussion-state columns on a published contribution.

create or replace function public.set_perspective_discussion_status(
  p_contribution_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  contribution_row public.perspective_contributions%rowtype;
begin
  if actor_id is null then
    raise exception 'Sign-in is required';
  end if;

  if p_status is null or p_status not in ('open', 'closed') then
    raise exception 'Choose a valid discussion status';
  end if;

  select * into contribution_row
  from public.perspective_contributions
  where id = p_contribution_id
  for update;

  if not found
     or contribution_row.visibility <> 'public'
     or contribution_row.moderation_status <> 'published' then
    raise exception 'Published perspective not found';
  end if;

  if contribution_row.owner_user_id is distinct from actor_id and not public.is_zakyron_moderator() then
    raise exception 'Only the contributor or an authorized moderator can change discussion status';
  end if;

  update public.perspective_contributions
  set discussion_status = p_status,
      discussion_closed_at = case when p_status = 'closed' then now() else null end,
      discussion_closed_by = case when p_status = 'closed' then actor_id else null end
  where id = p_contribution_id;
end;
$$;

create or replace function public.protect_perspective_contribution_writes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  moderator boolean := public.is_zakyron_moderator();
begin
  if tg_op = 'INSERT' then
    if actor is not null then
      new.owner_user_id := actor;
      new.published_at := null;
      new.moderation_reason := null;
      if new.programme_key is null or new.subcategory_key is null then
        raise exception 'A programme and subcategory are required';
      end if;
      if new.visibility = 'public' and new.programme_key = 'human_life' and new.evidence_kind is null then
        raise exception 'Human Life contributions must distinguish the kind of evidence';
      end if;
    end if;
    return new;
  end if;

  if actor is null then
    return new;
  end if;

  if new.owner_user_id is distinct from old.owner_user_id then
    raise exception 'Contribution ownership cannot be changed';
  end if;

  if actor = old.owner_user_id
     and old.moderation_status = 'published'
     and new.visibility = 'private'
     and new.moderation_status = 'draft' then
    new.published_at := null;
    new.moderation_reason := old.moderation_reason;
    return new;
  end if;

  if actor = old.owner_user_id
     and old.moderation_status = 'published'
     and new.moderation_status = 'published'
     and new.visibility = 'public'
     and new.contribution_type is not distinct from old.contribution_type
     and new.title is not distinct from old.title
     and new.body is not distinct from old.body
     and new.topic is not distinct from old.topic
     and new.programme_key is not distinct from old.programme_key
     and new.subcategory_key is not distinct from old.subcategory_key
     and new.public_display_name is not distinct from old.public_display_name
     and new.human_authorship_attested is not distinct from old.human_authorship_attested
     and new.published_at is not distinct from old.published_at
     and new.moderation_reason is not distinct from old.moderation_reason then
    return new;
  end if;

  if moderator then
    if new.moderation_status is distinct from old.moderation_status
       and char_length(btrim(coalesce(new.moderation_reason, ''))) < 3 then
      raise exception 'A moderation reason is required';
    end if;
    if new.moderation_status = 'published' then
      new.human_authorship_attested := true;
      new.authorship_notice_version := 'human-authorship-v1';
      new.authorship_attested_at := coalesce(new.authorship_attested_at, now());
      new.visibility := 'public';
      new.published_at := coalesce(new.published_at, now());
    elsif new.moderation_status in ('returned', 'hidden', 'removed') then
      new.published_at := old.published_at;
    end if;
    return new;
  end if;

  if actor is distinct from old.owner_user_id then
    raise exception 'Only the contributor or a moderator can change this contribution';
  end if;

  if new.human_authorship_attested is distinct from old.human_authorship_attested
     or new.authorship_notice_version is distinct from old.authorship_notice_version
     or new.authorship_attested_at is distinct from old.authorship_attested_at then
    raise exception 'Authorship confirmation is recorded by staff review';
  end if;

  if new.published_at is distinct from old.published_at
     and not (old.moderation_status = 'published' and new.visibility = 'private') then
    raise exception 'Publication timestamps are controlled by review';
  end if;
  if new.moderation_reason is distinct from old.moderation_reason then
    raise exception 'Moderation reasons are controlled by review';
  end if;

  if old.moderation_status = 'published' then
    if new.visibility = 'private' and new.moderation_status = 'draft' then
      new.published_at := null;
      new.moderation_reason := old.moderation_reason;
      return new;
    end if;
    raise exception 'Unpublish a contribution before editing it';
  end if;

  if new.moderation_status = 'published' then
    raise exception 'Contributors cannot publish their own submissions';
  end if;

  if new.visibility = 'public' then
    if new.publication_notice_version is distinct from 'human-perspectives-publication-v1'
       or new.publication_confirmed_at is null then
      raise exception 'Publication confirmation is required';
    end if;
    if new.programme_key = 'human_life' and new.evidence_kind is null then
      raise exception 'Human Life contributions must distinguish the kind of evidence';
    end if;
    new.moderation_status := 'pending_review';
  end if;

  return new;
end;
$$;
