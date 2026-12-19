-- Human Perspectives Phase 3: contribution lifecycle, revision history, moderation audit, and appeals.
-- Public content is never silently repurposed; lifecycle changes are explicit and auditable.

create table if not exists public.perspective_contribution_revisions (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null references public.perspective_contributions(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  title text not null,
  body text not null,
  topic text not null,
  visibility text not null,
  moderation_status text not null,
  created_at timestamptz not null default now(),
  unique (contribution_id, version_number)
);
create index if not exists perspective_revisions_owner_idx
  on public.perspective_contribution_revisions(owner_user_id, created_at desc);

create table if not exists public.perspective_moderation_appeals (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null references public.perspective_contributions(id) on delete cascade,
  appellant_user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 20 and 3000),
  status text not null default 'pending' check (status in ('pending','upheld','overturned','closed')),
  reviewer_user_id uuid references auth.users(id) on delete set null,
  reviewer_note text check (reviewer_note is null or char_length(reviewer_note) <= 2000),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index if not exists perspective_one_pending_appeal_idx
  on public.perspective_moderation_appeals(contribution_id, appellant_user_id)
  where status='pending';
create index if not exists perspective_appeal_queue_idx
  on public.perspective_moderation_appeals(created_at)
  where status='pending';

create table if not exists public.perspective_moderation_audit (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('contribution','comment','report','appeal')),
  target_id uuid not null,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(action) between 2 and 80),
  reason text check (reason is null or char_length(reason) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists perspective_moderation_audit_target_idx
  on public.perspective_moderation_audit(target_type, target_id, created_at desc);

alter table public.perspective_contribution_revisions enable row level security;
alter table public.perspective_moderation_appeals enable row level security;
alter table public.perspective_moderation_audit enable row level security;

revoke all on public.perspective_contribution_revisions from public, anon, authenticated;
revoke all on public.perspective_moderation_appeals from public, anon, authenticated;
revoke all on public.perspective_moderation_audit from public, anon, authenticated;

grant select on public.perspective_contribution_revisions to authenticated;
grant select, insert, update on public.perspective_moderation_appeals to authenticated;
grant select on public.perspective_moderation_audit to authenticated;

create policy "Owners and moderators read contribution revisions"
on public.perspective_contribution_revisions for select to authenticated
using (
  owner_user_id=(select auth.uid())
  or (select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true'
);

create policy "Appellants read own appeals"
on public.perspective_moderation_appeals for select to authenticated
using (appellant_user_id=(select auth.uid()));

create policy "Moderators read all appeals"
on public.perspective_moderation_appeals for select to authenticated
using ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

create policy "Owners submit appeals for own moderated contributions"
on public.perspective_moderation_appeals for insert to authenticated
with check (
  appellant_user_id=(select auth.uid())
  and status='pending'
  and reviewer_user_id is null
  and reviewed_at is null
  and exists (
    select 1 from public.perspective_contributions p
    where p.id=contribution_id
      and p.owner_user_id=(select auth.uid())
      and p.moderation_status in ('returned','hidden','removed')
  )
);

create policy "Moderators update appeals"
on public.perspective_moderation_appeals for update to authenticated
using ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true')
with check ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

create policy "Moderators read moderation audit"
on public.perspective_moderation_audit for select to authenticated
using ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

-- Keep appeal identity and initial state immutable; only a trusted moderator can resolve it.
create or replace function public.protect_perspective_appeal_write()
returns trigger language plpgsql security invoker set search_path=public as $$
declare moderator boolean := coalesce(auth.jwt()->'app_metadata'->>'zakyron_moderator','')='true';
begin
  if tg_op='INSERT' then
    if new.appellant_user_id is distinct from (select auth.uid())
       or new.status <> 'pending'
       or new.reviewer_user_id is not null
       or new.reviewed_at is not null then
      raise exception 'Appeals must be submitted by their authenticated owner';
    end if;
    return new;
  end if;
  if new.contribution_id is distinct from old.contribution_id
     or new.appellant_user_id is distinct from old.appellant_user_id
     or new.reason is distinct from old.reason then
    raise exception 'Appeal identity and reason cannot be changed';
  end if;
  if not moderator then
    raise exception 'Only a moderator can resolve an appeal';
  end if;
  if new.status='pending' or new.reviewer_user_id is distinct from (select auth.uid())
     or new.reviewed_at is null then
    raise exception 'A moderator resolution must record reviewer and timestamp';
  end if;
  return new;
end;
$$;
drop trigger if exists perspective_appeals_protect_write on public.perspective_moderation_appeals;
create trigger perspective_appeals_protect_write
before insert or update on public.perspective_moderation_appeals
for each row execute function public.protect_perspective_appeal_write();

-- Append-only audit rows: direct client writes are never granted.
create or replace function public.record_perspective_audit(
  p_target_type text, p_target_id uuid, p_action text, p_reason text default null
) returns void language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'zakyron_moderator','') <> 'true' then
    raise exception 'Moderator authorization required';
  end if;
  insert into public.perspective_moderation_audit(target_type,target_id,actor_user_id,action,reason)
  values (p_target_type,p_target_id,auth.uid(),p_action,left(p_reason,2000));
end;
$$;
revoke all on function public.record_perspective_audit(text,uuid,text,text) from public, anon, authenticated;
grant execute on function public.record_perspective_audit(text,uuid,text,text) to authenticated;

-- Edit through a guarded RPC so authors cannot alter owner IDs or moderation state.
create or replace function public.edit_own_perspective(
  p_contribution_id uuid, p_title text, p_body text, p_topic text
) returns text language plpgsql security definer set search_path=public as $$
declare current_row public.perspective_contributions%rowtype;
declare next_version integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into current_row from public.perspective_contributions
    where id=p_contribution_id and owner_user_id=auth.uid() for update;
  if not found then raise exception 'Contribution not found'; end if;
  if current_row.moderation_status in ('hidden','removed') then
    raise exception 'This contribution cannot be edited while restricted; submit an appeal';
  end if;
  if p_title is null or char_length(btrim(p_title)) not between 3 and 180
     or p_body is null or char_length(btrim(p_body)) not between 20 and 20000 then
    raise exception 'Title or contribution text is outside the allowed length';
  end if;
  if p_topic is null or p_topic not in ('Human dignity and rights','Society and governance','Education and learning','Health and wellbeing','Work and economic life','Family and relationships','Culture and identity','Science and technology','Environment and future generations','Philosophy and meaning','Peace and conflict','Community and belonging') then
    raise exception 'Choose a valid topic';
  end if;
  select coalesce(max(version_number),0)+1 into next_version
    from public.perspective_contribution_revisions where contribution_id=p_contribution_id;
  insert into public.perspective_contribution_revisions(
    contribution_id,owner_user_id,version_number,title,body,topic,visibility,moderation_status
  ) values (
    current_row.id,current_row.owner_user_id,next_version,current_row.title,current_row.body,
    current_row.topic,current_row.visibility,current_row.moderation_status
  );
  update public.perspective_contributions
  set title=btrim(p_title), body=btrim(p_body), topic=p_topic,
      moderation_status=case
        when current_row.visibility='public' then 'pending_review'
        else 'draft'
      end,
      published_at=null
  where id=p_contribution_id;
  return case when current_row.visibility='public'
    then 'updated_pending_review' else 'updated_private' end;
end;
$$;
revoke all on function public.edit_own_perspective(uuid,text,text,text) from public, anon;
grant execute on function public.edit_own_perspective(uuid,text,text,text) to authenticated;

-- Unpublishing is immediate: the public query stops returning the row before the action completes.
create or replace function public.unpublish_own_perspective(p_contribution_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  update public.perspective_contributions
  set visibility='private', moderation_status='draft', published_at=null,
      publication_notice_version=null, publication_confirmed_at=null
  where id=p_contribution_id and owner_user_id=auth.uid()
    and visibility='public' and moderation_status in ('pending_review','published','returned');
  if not found then raise exception 'Public contribution not found or not eligible to unpublish'; end if;
end;
$$;
revoke all on function public.unpublish_own_perspective(uuid) from public, anon;
grant execute on function public.unpublish_own_perspective(uuid) to authenticated;

comment on table public.perspective_contribution_revisions is 'Private snapshots of earlier contribution versions; owner and authorized moderators only.';
comment on table public.perspective_moderation_appeals is 'Private owner appeals of returned, hidden, or removed contributions.';
comment on table public.perspective_moderation_audit is 'Restricted, append-only record of moderation actions; does not duplicate contribution content.';


-- Resolve appeals atomically with the audit record and any return to review.
create or replace function public.resolve_perspective_appeal(
  p_appeal_id uuid, p_decision text, p_reviewer_note text default null
) returns void language plpgsql security definer set search_path=public as $$
declare appeal_row public.perspective_moderation_appeals%rowtype;
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'zakyron_moderator','') <> 'true' then
    raise exception 'Moderator authorization required';
  end if;
  if p_decision not in ('upheld','overturned','closed') then
    raise exception 'Invalid appeal decision';
  end if;
  select * into appeal_row from public.perspective_moderation_appeals
    where id=p_appeal_id and status='pending' for update;
  if not found then raise exception 'Pending appeal not found'; end if;
  update public.perspective_moderation_appeals
  set status=p_decision, reviewer_user_id=auth.uid(),
      reviewer_note=left(nullif(btrim(p_reviewer_note),''),2000), reviewed_at=now()
  where id=p_appeal_id;
  if p_decision='overturned' then
    update public.perspective_contributions
    set moderation_status='pending_review', published_at=null
    where id=appeal_row.contribution_id
      and moderation_status in ('returned','hidden','removed');
  end if;
  insert into public.perspective_moderation_audit(target_type,target_id,actor_user_id,action,reason)
  values ('appeal',p_appeal_id,auth.uid(),p_decision,left(nullif(btrim(p_reviewer_note),''),2000));
end;
$$;
revoke all on function public.resolve_perspective_appeal(uuid,text,text) from public, anon;
grant execute on function public.resolve_perspective_appeal(uuid,text,text) to authenticated;
