-- Staff decide whether a submission is human-authored.
-- Contributors submit for review. Publication records the staff confirmation.
-- Pending public submissions stay unpublished until that review.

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

drop policy if exists "Owners create private drafts or pending submissions" on public.perspective_contributions;
create policy "Owners create private drafts or pending submissions"
on public.perspective_contributions for insert to authenticated
with check (
  owner_user_id = (select auth.uid())
  and programme_key is not null
  and subcategory_key is not null
  and (
    (visibility = 'private' and moderation_status = 'draft')
    or (
      visibility = 'public' and moderation_status = 'pending_review'
      and publication_notice_version = 'human-perspectives-publication-v1'
      and publication_confirmed_at is not null
    )
  )
);

drop policy if exists "Owners update unpublished perspectives" on public.perspective_contributions;
create policy "Owners update unpublished perspectives"
on public.perspective_contributions for update to authenticated
using (owner_user_id = (select auth.uid()) and moderation_status <> 'published')
with check (
  owner_user_id = (select auth.uid())
  and moderation_status in ('draft', 'pending_review', 'returned', 'hidden')
  and (
    (visibility = 'private' and moderation_status in ('draft', 'returned', 'hidden'))
    or (
      visibility = 'public' and moderation_status in ('pending_review', 'returned', 'hidden')
      and publication_notice_version = 'human-perspectives-publication-v1'
      and publication_confirmed_at is not null
    )
  )
);

alter table public.perspective_contributions
  drop constraint if exists perspective_public_human_authorship_check;
alter table public.perspective_contributions
  add constraint perspective_public_human_authorship_check check (
    moderation_status <> 'published'
    or (human_authorship_attested = true
        and authorship_notice_version = 'human-authorship-v1'
        and authorship_attested_at is not null)
  );
