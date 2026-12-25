-- Programme platform end-to-end fixes.
-- Private drafts stay private without a public-authorship ceremony.
-- Anonymous public queries may filter on publication state.
-- Owner deletion keeps append-only moderation history.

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
      if new.visibility = 'public' and (
           new.human_authorship_attested is not true
           or new.authorship_notice_version is distinct from 'human-authorship-v1'
           or new.authorship_attested_at is null
         ) then
        raise exception 'Human authorship attestation is required';
      end if;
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
      if new.human_authorship_attested is not true
         or new.authorship_notice_version is distinct from 'human-authorship-v1'
         or new.authorship_attested_at is null then
        raise exception 'Legacy submissions cannot be published without human-authorship re-attestation';
      end if;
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
    if new.human_authorship_attested is not true
       or new.authorship_notice_version is distinct from 'human-authorship-v1'
       or new.authorship_attested_at is null then
      raise exception 'Human authorship attestation is required';
    end if;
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
      and human_authorship_attested = true
      and authorship_notice_version = 'human-authorship-v1'
      and authorship_attested_at is not null
    )
  )
);

drop policy if exists "Owners delete unpublished perspectives" on public.perspective_contributions;
drop policy if exists "Owners delete own perspectives" on public.perspective_contributions;
create policy "Owners delete own perspectives"
on public.perspective_contributions for delete to authenticated
using (owner_user_id = (select auth.uid()));

revoke select on public.perspective_contributions from anon;
grant select (
  id, contribution_type, title, body, topic, programme_key, subcategory_key,
  public_display_name, published_at, visibility, moderation_status,
  source_note, evidence_kind, geographic_context,
  references_note, rights_note, uncertainty_note, institutional_context, time_horizon
) on public.perspective_contributions to anon;

alter table public.perspective_moderation_events
  drop constraint if exists perspective_moderation_event_exactly_one_target;
alter table public.perspective_moderation_events
  add constraint perspective_moderation_event_exactly_one_target check (
    (
      (contribution_id is not null)::integer + (comment_id is not null)::integer = 1
    )
    or (
      contribution_id is null and comment_id is null
    )
  );

alter table public.perspective_moderation_events
  drop constraint if exists perspective_moderation_events_contribution_id_fkey;
alter table public.perspective_moderation_events
  drop constraint if exists perspective_moderation_events_comment_id_fkey;
alter table public.perspective_moderation_events
  add constraint perspective_moderation_events_contribution_id_fkey
  foreign key (contribution_id) references public.perspective_contributions(id) on delete set null;
alter table public.perspective_moderation_events
  add constraint perspective_moderation_events_comment_id_fkey
  foreign key (comment_id) references public.perspective_comments(id) on delete set null;

create or replace function public.prevent_perspective_moderation_event_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and new.id = old.id
     and new.moderator_user_id = old.moderator_user_id
     and new.decision = old.decision
     and new.reason = old.reason
     and new.created_at = old.created_at
     and (
       (
         old.contribution_id is not null
         and new.contribution_id is null
         and new.comment_id is not distinct from old.comment_id
         and not exists (
           select 1 from public.perspective_contributions p where p.id = old.contribution_id
         )
       )
       or (
         old.comment_id is not null
         and new.comment_id is null
         and new.contribution_id is not distinct from old.contribution_id
         and not exists (
           select 1 from public.perspective_comments c where c.id = old.comment_id
         )
       )
     ) then
    return new;
  end if;
  raise exception 'Moderation events are append-only';
end;
$$;
