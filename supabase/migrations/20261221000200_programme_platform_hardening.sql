-- Harden the programme platform foundation.
-- Private by default. Public only after human authorship, confirmation and review.
-- Does not publish existing records or expose private attachments.

alter table public.programme_categories enable row level security;
revoke all on public.programme_categories from public, anon, authenticated;
grant select on public.programme_categories to anon, authenticated;
drop policy if exists "Public read active programme taxonomy" on public.programme_categories;
create policy "Public read active programme taxonomy"
on public.programme_categories for select to anon, authenticated
using (active = true);

alter table public.perspective_contributions
  add column if not exists source_note text,
  add column if not exists evidence_kind text,
  add column if not exists geographic_context text,
  add column if not exists references_note text,
  add column if not exists rights_note text,
  add column if not exists uncertainty_note text,
  add column if not exists institutional_context text,
  add column if not exists time_horizon text;

alter table public.perspective_contributions
  drop constraint if exists perspective_source_note_length,
  drop constraint if exists perspective_evidence_kind_check,
  drop constraint if exists perspective_geographic_context_length,
  drop constraint if exists perspective_references_note_length,
  drop constraint if exists perspective_rights_note_length,
  drop constraint if exists perspective_uncertainty_note_length,
  drop constraint if exists perspective_institutional_context_length,
  drop constraint if exists perspective_time_horizon_length;

alter table public.perspective_contributions
  add constraint perspective_source_note_length check (source_note is null or char_length(source_note) <= 2000),
  add constraint perspective_evidence_kind_check check (
    evidence_kind is null or evidence_kind in (
      'documented_event','verified_record','estimate','official_statistic','reported_information','community_knowledge'
    )
  ),
  add constraint perspective_geographic_context_length check (geographic_context is null or char_length(geographic_context) <= 240),
  add constraint perspective_references_note_length check (references_note is null or char_length(references_note) <= 4000),
  add constraint perspective_rights_note_length check (rights_note is null or char_length(rights_note) <= 2000),
  add constraint perspective_uncertainty_note_length check (uncertainty_note is null or char_length(uncertainty_note) <= 2000),
  add constraint perspective_institutional_context_length check (institutional_context is null or char_length(institutional_context) <= 2000),
  add constraint perspective_time_horizon_length check (time_horizon is null or char_length(time_horizon) <= 240);

create index if not exists perspective_public_search_idx
  on public.perspective_contributions
  using gin (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(body,'')))
  where visibility = 'public' and moderation_status = 'published';

-- Anonymous readers may see published text, never owner identifiers.
-- visibility and moderation_status are granted so public queries can filter;
-- RLS still hides every unpublished or private row.
revoke select on public.perspective_contributions from anon;
grant select (
  id, contribution_type, title, body, topic, programme_key, subcategory_key,
  public_display_name, published_at, visibility, moderation_status,
  source_note, evidence_kind, geographic_context,
  references_note, rights_note, uncertainty_note, institutional_context, time_horizon
) on public.perspective_contributions to anon;

create or replace function public.is_zakyron_moderator()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'zakyron_moderator', 'false') = 'true';
$$;
revoke all on function public.is_zakyron_moderator() from public;
grant execute on function public.is_zakyron_moderator() to authenticated, anon;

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

  -- Contributors cannot assign moderation outcomes or rewrite audit fields.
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

drop trigger if exists perspective_contributions_protect_writes on public.perspective_contributions;
create trigger perspective_contributions_protect_writes
before insert or update on public.perspective_contributions
for each row execute function public.protect_perspective_contribution_writes();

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
      and human_authorship_attested = true
    )
  )
);

drop policy if exists "Owners unpublish own published perspectives" on public.perspective_contributions;
create policy "Owners unpublish own published perspectives"
on public.perspective_contributions for update to authenticated
using (owner_user_id = (select auth.uid()) and moderation_status = 'published' and visibility = 'public')
with check (
  owner_user_id = (select auth.uid())
  and visibility = 'private'
  and moderation_status = 'draft'
);

drop policy if exists "Moderators read public perspective submissions" on public.perspective_contributions;
create policy "Moderators read public perspective submissions"
on public.perspective_contributions for select to authenticated
using (
  public.is_zakyron_moderator()
  and visibility = 'public'
  and moderation_status in ('pending_review', 'published', 'returned', 'hidden', 'removed')
);

alter table public.perspective_comments
  add column if not exists moderation_reason text;

alter table public.perspective_comments
  drop constraint if exists perspective_comment_reason_length;
alter table public.perspective_comments
  add constraint perspective_comment_reason_length
  check (moderation_reason is null or char_length(moderation_reason) <= 2000);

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
begin
  if tg_op = 'INSERT' then
    if actor is not null then
      new.author_user_id := actor;
      new.moderation_status := 'pending_review';
      new.moderation_reason := null;
    end if;
    if not exists (
      select 1 from public.perspective_contributions p
      where p.id = new.contribution_id
        and p.visibility = 'public'
        and p.moderation_status = 'published'
    ) then
      raise exception 'Comments are allowed only on published contributions';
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
  if old.moderation_status <> 'pending_review' or new.moderation_status <> 'pending_review' then
    raise exception 'Only pending comments can be edited by their author';
  end if;
  if new.moderation_reason is distinct from old.moderation_reason then
    raise exception 'Moderation reasons are controlled by review';
  end if;
  return new;
end;
$$;

drop trigger if exists perspective_comments_protect_writes on public.perspective_comments;
create trigger perspective_comments_protect_writes
before insert or update on public.perspective_comments
for each row execute function public.protect_perspective_comment_writes();

drop policy if exists "Authors submit comments for review" on public.perspective_comments;
create policy "Authors submit comments for review"
on public.perspective_comments for insert to authenticated
with check (
  author_user_id = (select auth.uid())
  and moderation_status = 'pending_review'
  and exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id and p.visibility = 'public' and p.moderation_status = 'published'
  )
);

drop policy if exists "Moderators manage comment review" on public.perspective_comments;
create policy "Moderators read comments for review"
on public.perspective_comments for select to authenticated
using (public.is_zakyron_moderator());
create policy "Moderators update comment review"
on public.perspective_comments for update to authenticated
using (public.is_zakyron_moderator())
with check (public.is_zakyron_moderator());

create or replace function public.protect_perspective_report_writes()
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
      new.reporter_user_id := actor;
      new.status := 'open';
      new.resolved_at := null;
    end if;
    if new.contribution_id is not null then
      if not exists (
        select 1 from public.perspective_contributions p
        where p.id = new.contribution_id
          and p.visibility = 'public'
          and p.moderation_status = 'published'
      ) then
        raise exception 'Reports can target only published contributions';
      end if;
    elsif new.comment_id is not null then
      if not exists (
        select 1
        from public.perspective_comments c
        join public.perspective_contributions p on p.id = c.contribution_id
        where c.id = new.comment_id
          and c.moderation_status = 'published'
          and p.visibility = 'public'
          and p.moderation_status = 'published'
      ) then
        raise exception 'Reports can target only published comments';
      end if;
    else
      raise exception 'A report must name one published target';
    end if;
    return new;
  end if;

  if actor is null then
    return new;
  end if;
  if not moderator then
    raise exception 'Only moderators can update reports';
  end if;
  if new.reporter_user_id is distinct from old.reporter_user_id
     or new.contribution_id is distinct from old.contribution_id
     or new.comment_id is distinct from old.comment_id
     or new.reason is distinct from old.reason then
    raise exception 'Report identity cannot be changed';
  end if;
  if new.status in ('resolved', 'dismissed') then
    new.resolved_at := coalesce(new.resolved_at, now());
  end if;
  return new;
end;
$$;

drop trigger if exists perspective_reports_protect_writes on public.perspective_reports;
create trigger perspective_reports_protect_writes
before insert or update on public.perspective_reports
for each row execute function public.protect_perspective_report_writes();

drop policy if exists "Users submit reports" on public.perspective_reports;
create policy "Users submit reports"
on public.perspective_reports for insert to authenticated
with check (
  reporter_user_id = (select auth.uid())
  and status = 'open'
  and (
    (
      contribution_id is not null and comment_id is null
      and exists (
        select 1 from public.perspective_contributions p
        where p.id = contribution_id and p.visibility = 'public' and p.moderation_status = 'published'
      )
    )
    or (
      comment_id is not null and contribution_id is null
      and exists (
        select 1
        from public.perspective_comments c
        join public.perspective_contributions p on p.id = c.contribution_id
        where c.id = comment_id
          and c.moderation_status = 'published'
          and p.visibility = 'public'
          and p.moderation_status = 'published'
      )
    )
  )
);

create table if not exists public.perspective_appeals (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null references public.perspective_contributions(id) on delete cascade,
  appellant_user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 12 and 2000),
  status text not null default 'open' check (status in ('open', 'upheld', 'overturned')),
  review_reason text check (review_reason is null or char_length(review_reason) <= 2000),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index if not exists perspective_appeals_one_open_idx
  on public.perspective_appeals(contribution_id)
  where status = 'open';
alter table public.perspective_appeals enable row level security;
revoke all on public.perspective_appeals from public, anon, authenticated;
grant select, insert, update on public.perspective_appeals to authenticated;

create or replace function public.protect_perspective_appeal_writes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  moderator boolean := public.is_zakyron_moderator();
  contribution public.perspective_contributions%rowtype;
begin
  if tg_op = 'INSERT' then
    if actor is not null then
      new.appellant_user_id := actor;
      new.status := 'open';
      new.review_reason := null;
      new.reviewed_at := null;
    end if;
    select * into contribution from public.perspective_contributions where id = new.contribution_id;
    if contribution.id is null or contribution.owner_user_id is distinct from actor then
      raise exception 'Only the contributor can appeal a decision';
    end if;
    if contribution.moderation_status not in ('returned', 'hidden', 'removed') then
      raise exception 'Appeals are available after a return, hide or removal decision';
    end if;
    return new;
  end if;

  if actor is null then
    return new;
  end if;
  if not moderator then
    raise exception 'Only moderators can review appeals';
  end if;
  if new.contribution_id is distinct from old.contribution_id
     or new.appellant_user_id is distinct from old.appellant_user_id
     or new.reason is distinct from old.reason then
    raise exception 'Appeal identity cannot be changed';
  end if;
  if new.status not in ('upheld', 'overturned') then
    raise exception 'Appeal review must uphold or overturn the earlier decision';
  end if;
  if char_length(btrim(coalesce(new.review_reason, ''))) < 3 then
    raise exception 'A second-review reason is required';
  end if;
  new.reviewed_at := coalesce(new.reviewed_at, now());
  return new;
end;
$$;

drop trigger if exists perspective_appeals_protect_writes on public.perspective_appeals;
create trigger perspective_appeals_protect_writes
before insert or update on public.perspective_appeals
for each row execute function public.protect_perspective_appeal_writes();

create policy "Contributors read own appeals"
on public.perspective_appeals for select to authenticated
using (appellant_user_id = (select auth.uid()));
create policy "Contributors submit own appeals"
on public.perspective_appeals for insert to authenticated
with check (appellant_user_id = (select auth.uid()) and status = 'open');
create policy "Moderators read appeals"
on public.perspective_appeals for select to authenticated
using (public.is_zakyron_moderator());
create policy "Moderators review appeals"
on public.perspective_appeals for update to authenticated
using (public.is_zakyron_moderator())
with check (public.is_zakyron_moderator());

create table if not exists public.perspective_action_limits (
  actor_user_id uuid not null references auth.users(id) on delete cascade,
  action_key text not null,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 1,
  primary key (actor_user_id, action_key)
);
alter table public.perspective_action_limits enable row level security;
revoke all on public.perspective_action_limits from public, anon, authenticated;

create or replace function public.consume_perspective_rate_limit(p_action text, p_limit integer, p_window_seconds integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  current_count integer;
begin
  if actor is null then
    raise exception 'Authentication is required';
  end if;
  insert into public.perspective_action_limits(actor_user_id, action_key, window_started_at, request_count)
  values (actor, p_action, now(), 1)
  on conflict (actor_user_id, action_key) do update
    set request_count = case
          when public.perspective_action_limits.window_started_at < now() - make_interval(secs => p_window_seconds) then 1
          else public.perspective_action_limits.request_count + 1
        end,
        window_started_at = case
          when public.perspective_action_limits.window_started_at < now() - make_interval(secs => p_window_seconds) then now()
          else public.perspective_action_limits.window_started_at
        end
  returning request_count into current_count;
  if current_count > p_limit then
    raise exception 'Please wait before sending another request';
  end if;
end;
$$;
revoke all on function public.consume_perspective_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.consume_perspective_rate_limit(text, integer, integer) to authenticated;

create or replace function public.enforce_perspective_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  if tg_table_name = 'perspective_comments' then
    perform public.consume_perspective_rate_limit('comment', 8, 600);
  elsif tg_table_name = 'perspective_reports' then
    perform public.consume_perspective_rate_limit('report', 6, 3600);
  elsif tg_table_name = 'perspective_appeals' then
    perform public.consume_perspective_rate_limit('appeal', 4, 86400);
  elsif tg_table_name = 'perspective_contributions' then
    perform public.consume_perspective_rate_limit('contribution', 12, 3600);
  end if;
  return new;
end;
$$;

drop trigger if exists perspective_comments_rate_limit on public.perspective_comments;
create trigger perspective_comments_rate_limit
before insert on public.perspective_comments
for each row execute function public.enforce_perspective_rate_limit();
drop trigger if exists perspective_reports_rate_limit on public.perspective_reports;
create trigger perspective_reports_rate_limit
before insert on public.perspective_reports
for each row execute function public.enforce_perspective_rate_limit();
drop trigger if exists perspective_appeals_rate_limit on public.perspective_appeals;
create trigger perspective_appeals_rate_limit
before insert on public.perspective_appeals
for each row execute function public.enforce_perspective_rate_limit();
drop trigger if exists perspective_contributions_rate_limit on public.perspective_contributions;
create trigger perspective_contributions_rate_limit
before insert on public.perspective_contributions
for each row execute function public.enforce_perspective_rate_limit();

-- Recreate the contribution audit trigger so comment decisions are recorded too,
-- and so clients cannot forge moderation events.
create or replace function public.record_perspective_moderation_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.moderation_status is distinct from new.moderation_status
     and public.is_zakyron_moderator() then
    insert into public.perspective_moderation_events(
      contribution_id, moderator_user_id, decision, reason
    ) values (
      new.id, (select auth.uid()), new.moderation_status,
      btrim(new.moderation_reason)
    );
  end if;
  return new;
end;
$$;

create or replace function public.record_perspective_comment_moderation_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.moderation_status is distinct from new.moderation_status
     and public.is_zakyron_moderator() then
    insert into public.perspective_moderation_events(
      comment_id, moderator_user_id, decision, reason
    ) values (
      new.id, (select auth.uid()), new.moderation_status,
      btrim(new.moderation_reason)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists perspective_comment_moderation_audit on public.perspective_comments;
create trigger perspective_comment_moderation_audit
after update of moderation_status on public.perspective_comments
for each row execute function public.record_perspective_comment_moderation_event();

revoke insert, update, delete on public.perspective_moderation_events from authenticated, anon, public;
grant select on public.perspective_moderation_events to authenticated;
drop policy if exists "Moderators append moderation events" on public.perspective_moderation_events;

create policy "Contributors read moderation history for their records"
on public.perspective_moderation_events for select to authenticated
using (
  exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id and p.owner_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.perspective_comments c
    where c.id = comment_id and c.author_user_id = (select auth.uid())
  )
);

create or replace function public.prevent_perspective_moderation_event_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Moderation events are append-only';
end;
$$;
drop trigger if exists perspective_moderation_events_append_only on public.perspective_moderation_events;
create trigger perspective_moderation_events_append_only
before update or delete on public.perspective_moderation_events
for each row execute function public.prevent_perspective_moderation_event_mutation();

create or replace function public.set_perspective_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Keep supporting media private even after a contribution is published.
-- Public pages never receive storage paths or signed URLs for these files.

comment on table public.perspective_appeals is 'Contributor appeals and second editorial review for Human Perspectives decisions.';
comment on table public.perspective_action_limits is 'Per-account rate limits for contribution, comment, report and appeal writes.';
