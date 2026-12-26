-- Human Perspectives hardening: moderator reads, owner write limits,
-- identifier grants, reply visibility, and trusted moderation claims.

create policy "Moderators read all perspectives"
on public.perspective_contributions
for select to authenticated
using ((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

create policy "Moderators read all comments"
on public.perspective_comments
for select to authenticated
using ((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

drop policy if exists "Owners update unpublished perspectives" on public.perspective_contributions;
create policy "Owners update unpublished perspectives"
on public.perspective_contributions
for update to authenticated
using (
  owner_user_id=(select auth.uid())
  and moderation_status in ('draft','pending_review','returned')
)
with check (
  owner_user_id=(select auth.uid())
  and moderation_status in ('draft','pending_review','returned')
  and (
    (visibility='private' and moderation_status in ('draft','returned'))
    or (
      visibility='public'
      and moderation_status in ('pending_review','returned')
      and publication_notice_version='human-perspectives-publication-v1'
      and publication_confirmed_at is not null
    )
  )
);

drop policy if exists "Owners delete own perspectives" on public.perspective_contributions;
create policy "Owners delete unpublished perspectives"
on public.perspective_contributions
for delete to authenticated
using (
  owner_user_id=(select auth.uid())
  and moderation_status in ('draft','pending_review','returned')
);

create or replace function public.protect_perspective_contribution_write()
returns trigger
language plpgsql
security invoker
set search_path=public
as $$
declare
  moderator boolean := coalesce(auth.jwt()->'app_metadata'->>'zakyron_moderator','')='true';
begin
  if current_user in ('postgres','supabase_admin','service_role') then
    return new;
  end if;

  if tg_op='INSERT' then
    if new.owner_user_id is distinct from (select auth.uid()) then
      raise exception 'Contribution owner is assigned from the signed-in account';
    end if;
    if new.moderation_status='published' or new.published_at is not null then
      raise exception 'Contributions cannot be published by the author';
    end if;
    return new;
  end if;

  if new.owner_user_id is distinct from old.owner_user_id then
    raise exception 'Contribution owner cannot be changed';
  end if;

  if not moderator then
    if new.moderation_status in ('published','hidden','removed')
       or old.moderation_status in ('published','hidden','removed')
       or new.published_at is distinct from old.published_at then
      raise exception 'Only a moderator can publish, hide, restore, or remove a contribution';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists perspective_contributions_protect_write on public.perspective_contributions;
create trigger perspective_contributions_protect_write
before insert or update on public.perspective_contributions
for each row execute function public.protect_perspective_contribution_write();

create or replace function public.validate_perspective_comment()
returns trigger
language plpgsql
security invoker
set search_path=public
as $$
declare parent_row public.perspective_comments%rowtype;
begin
  if not exists(
    select 1 from public.perspective_contributions p
    where p.id=new.perspective_id and p.visibility='public' and p.moderation_status='published'
  ) then
    raise exception 'Discussion is only available on published perspectives';
  end if;
  if new.parent_comment_id is not null then
    select * into parent_row from public.perspective_comments where id=new.parent_comment_id;
    if not found
       or parent_row.perspective_id<>new.perspective_id
       or parent_row.parent_comment_id is not null
       or parent_row.moderation_status<>'visible' then
      raise exception 'Replies must target a visible top-level comment on the same perspective';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.protect_perspective_comment_write()
returns trigger
language plpgsql
security invoker
set search_path=public
as $$
declare
  moderator boolean := coalesce(auth.jwt()->'app_metadata'->>'zakyron_moderator','')='true';
begin
  if current_user in ('postgres','supabase_admin','service_role') then
    return new;
  end if;
  if tg_op='INSERT' then
    if new.author_user_id is distinct from (select auth.uid()) then
      raise exception 'Comment author is assigned from the signed-in account';
    end if;
    if new.moderation_status<>'visible' then
      raise exception 'Comments cannot be created in a moderated state';
    end if;
    return new;
  end if;
  if new.author_user_id is distinct from old.author_user_id
     or new.perspective_id is distinct from old.perspective_id then
    raise exception 'Comment authorship and perspective cannot be changed';
  end if;
  if not moderator and new.moderation_status is distinct from old.moderation_status then
    raise exception 'Only a moderator can change comment moderation state';
  end if;
  return new;
end;
$$;

drop trigger if exists perspective_comments_protect_write on public.perspective_comments;
create trigger perspective_comments_protect_write
before insert or update on public.perspective_comments
for each row execute function public.protect_perspective_comment_write();

create or replace function public.protect_perspective_comment_report_write()
returns trigger
language plpgsql
security invoker
set search_path=public
as $$
declare
  moderator boolean := coalesce(auth.jwt()->'app_metadata'->>'zakyron_moderator','')='true';
begin
  if current_user in ('postgres','supabase_admin','service_role') then
    return new;
  end if;
  if tg_op='INSERT' then
    if new.reporter_user_id is distinct from (select auth.uid()) then
      raise exception 'Reporter is assigned from the signed-in account';
    end if;
    if new.status<>'open' or new.reviewed_at is not null or new.reviewed_by is not null then
      raise exception 'Reports cannot be pre-reviewed by the reporter';
    end if;
    return new;
  end if;
  if not moderator then
    raise exception 'Only a moderator can review a report';
  end if;
  if new.comment_id is distinct from old.comment_id
     or new.reporter_user_id is distinct from old.reporter_user_id
     or new.reason is distinct from old.reason then
    raise exception 'Report identity cannot be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists perspective_comment_reports_protect_write on public.perspective_comment_reports;
create trigger perspective_comment_reports_protect_write
before insert or update on public.perspective_comment_reports
for each row execute function public.protect_perspective_comment_report_write();

-- Anonymous clients receive only public fields. Account identifiers stay off the public API.
revoke all on public.perspective_contributions from anon;
grant select (
  id, contribution_type, title, body, topic, visibility, moderation_status,
  public_display_name, published_at, created_at
) on public.perspective_contributions to anon;

revoke all on public.perspective_comments from anon;
grant select (
  id, perspective_id, parent_comment_id, body, moderation_status, created_at, updated_at
) on public.perspective_comments to anon;

revoke all on public.perspective_comment_reports from authenticated;
grant select (id, comment_id, reason, details, status, created_at, reviewed_at) on public.perspective_comment_reports to authenticated;
grant insert (comment_id, reporter_user_id, reason, details, status) on public.perspective_comment_reports to authenticated;
grant update (status, reviewed_at, reviewed_by) on public.perspective_comment_reports to authenticated;

create or replace view public.own_perspective_contributions
with (security_invoker=true) as
select
  id, contribution_type, title, body, topic, visibility, moderation_status,
  public_display_name, created_at, updated_at, published_at
from public.perspective_contributions
where owner_user_id=(select auth.uid());

revoke all on public.own_perspective_contributions from public, anon, authenticated;
grant select on public.own_perspective_contributions to authenticated;

create or replace function public.own_recent_perspective_comment_count(p_since timestamptz)
returns integer
language sql
stable
security definer
set search_path=public
as $$
  select count(*)::integer
  from public.perspective_comments
  where author_user_id=(select auth.uid())
    and created_at>=p_since;
$$;

revoke all on function public.own_recent_perspective_comment_count(timestamptz) from public, anon;
grant execute on function public.own_recent_perspective_comment_count(timestamptz) to authenticated;

comment on view public.own_perspective_contributions is 'Owner-scoped Human Perspectives without exposing account identifiers to other readers.';
comment on function public.own_recent_perspective_comment_count(timestamptz) is 'Counts the signed-in author''s recent comments for application rate limiting.';
