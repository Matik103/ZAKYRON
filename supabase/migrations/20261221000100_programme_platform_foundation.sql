-- ZAKYRON programme platform foundation.
-- Adds programme classification and human-authorship attestation to Human Perspectives,
-- plus a moderated discussion/reporting foundation. No existing records are made public.
-- Also reconciles the earlier production discussion/lifecycle schema, which used
-- perspective_id, immediately visible comments, and separate appeal/audit tables.

do $$
begin
  if to_regclass('public.perspective_comments') is not null then
    if exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'perspective_comments' and column_name = 'perspective_id'
    ) and not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'perspective_comments' and column_name = 'contribution_id'
    ) then
      drop trigger if exists perspective_comments_validate on public.perspective_comments;
      drop trigger if exists perspective_comments_protect_write on public.perspective_comments;
      drop policy if exists "Read visible comments on published perspectives" on public.perspective_comments;
      drop policy if exists "Signed in users comment on published perspectives" on public.perspective_comments;
      drop policy if exists "Authors edit own visible comments" on public.perspective_comments;
      drop policy if exists "Authors delete own comments" on public.perspective_comments;
      drop policy if exists "Moderators moderate comments" on public.perspective_comments;
      drop policy if exists "Moderators read all comments" on public.perspective_comments;
      alter table public.perspective_comments rename column perspective_id to contribution_id;
    end if;

    alter table public.perspective_comments drop constraint if exists perspective_comments_body_check;
    alter table public.perspective_comments drop constraint if exists perspective_comments_moderation_status_check;
    update public.perspective_comments
      set moderation_status = 'published'
      where moderation_status = 'visible';
    alter table public.perspective_comments
      alter column moderation_status set default 'pending_review';
    alter table public.perspective_comments
      add constraint perspective_comments_body_check
      check (char_length(btrim(body)) between 2 and 5000);
    alter table public.perspective_comments
      add constraint perspective_comments_moderation_status_check
      check (moderation_status in ('pending_review', 'published', 'hidden', 'removed'));
  end if;

  drop trigger if exists perspective_contributions_protect_write on public.perspective_contributions;
  drop policy if exists "Moderators read all perspectives" on public.perspective_contributions;
  drop policy if exists "Owners delete unpublished perspectives" on public.perspective_contributions;
  drop policy if exists "Owners delete own perspectives" on public.perspective_contributions;
  create policy "Owners delete own perspectives"
    on public.perspective_contributions for delete to authenticated
    using (owner_user_id = (select auth.uid()));

  if to_regprocedure('public.edit_own_perspective(uuid,text,text,text)') is not null then
    revoke all on function public.edit_own_perspective(uuid, text, text, text) from public, anon, authenticated;
  end if;
  if to_regprocedure('public.unpublish_own_perspective(uuid)') is not null then
    revoke all on function public.unpublish_own_perspective(uuid) from public, anon, authenticated;
  end if;
  if to_regprocedure('public.resolve_perspective_appeal(uuid,text,text)') is not null then
    revoke all on function public.resolve_perspective_appeal(uuid, text, text) from public, anon, authenticated;
  end if;
  if to_regprocedure('public.record_perspective_audit(text,uuid,text,text)') is not null then
    revoke all on function public.record_perspective_audit(text, uuid, text, text) from public, anon, authenticated;
  end if;
end;
$$;

create table if not exists public.programme_categories (
  programme_key text not null,
  subcategory_key text not null,
  programme_label text not null,
  subcategory_label text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (programme_key, subcategory_key)
);

insert into public.programme_categories(programme_key,subcategory_key,programme_label,subcategory_label) values
('human_voice','lived_experience','Human Voice','Lived experience and personal perspectives'),
('human_voice','community_voice','Human Voice','Community voice and representation'),
('human_voice','displacement','Human Voice','Refugee and displacement experiences'),
('human_voice','intergenerational_dialogue','Human Voice','Intergenerational dialogue'),
('human_voice','public_deliberation','Human Voice','Public dialogue and deliberation'),
('human_memory','oral_history','Human Memory','Oral history and testimony'),
('human_memory','family_history','Human Memory','Family and genealogy history'),
('human_memory','community_history','Human Memory','Local and community history'),
('human_memory','cultural_heritage','Human Memory','Cultural heritage and traditions'),
('human_memory','displacement_records','Human Memory','Displacement and lost records'),
('human_memory','digital_preservation','Human Memory','Digital preservation and stewardship'),
('human_life','birth_registration','Human Life','Birth registration and vital statistics'),
('human_life','mortality','Human Life','Mortality and causes of death'),
('human_life','longevity','Human Life','Longevity and ageing'),
('human_life','demographic_change','Human Life','Demographic change and population'),
('human_life','preventable_mortality','Human Life','Preventable mortality'),
('human_life','health_inequity','Human Life','Health inequality and access'),
('human_life','vital_statistics','Human Life','Vital-statistics methodology'),
('planet','climate','Humanity and the Planet','Climate change and adaptation'),
('planet','biodiversity','Humanity and the Planet','Biodiversity and ecosystems'),
('planet','pollution','Humanity and the Planet','Pollution and environmental health'),
('planet','water','Humanity and the Planet','Water security'),
('planet','food_resources','Humanity and the Planet','Food and resource security'),
('planet','community_resilience','Humanity and the Planet','Community resilience and local environmental knowledge'),
('human_knowledge','open_knowledge','Human Knowledge','Open and accessible knowledge'),
('human_knowledge','public_science','Human Knowledge','Public science and research literacy'),
('human_knowledge','interdisciplinary_research','Human Knowledge','Cross-disciplinary research'),
('human_knowledge','community_expert_dialogue','Human Knowledge','Community knowledge and expert dialogue'),
('human_knowledge','knowledge_stewardship','Human Knowledge','Knowledge stewardship'),
('human_cooperation','ethical_partnerships','Human Cooperation','Ethical partnerships'),
('human_cooperation','institutional_collaboration','Human Cooperation','Institutional collaboration'),
('human_cooperation','research_governance','Human Cooperation','Research and data governance'),
('human_cooperation','capacity_building','Human Cooperation','Capacity building and shared capability'),
('human_cooperation','oversight','Human Cooperation','Independent oversight and accountability'),
('human_future','future_generations','Human Future','Future generations and long-term wellbeing'),
('human_future','technology_agency','Human Future','Technology, AI and human agency'),
('human_future','institutional_continuity','Human Future','Institutional continuity and stewardship'),
('human_future','long_term_development','Human Future','Long-term human development'),
('human_voice','underrepresented_voices','Human Voice','Underrepresented and marginalised voices'),
('human_voice','civic_participation','Human Voice','Civic participation and shared decision-making'),
('human_memory','historical_collections','Human Memory','Historical collections and archives'),
('human_life','maternal_child_health','Human Life','Maternal and child health'),
('planet','restoration','Humanity and the Planet','Conservation and ecological restoration'),
('human_knowledge','research_methods','Human Knowledge','Research methods and evidence literacy'),
('human_cooperation','community_partnerships','Human Cooperation','Community-led partnerships'),
('human_future','future_technology_governance','Human Future','Governance of emerging technologies'),
('human_future','intergenerational_equity','Human Future','Intergenerational equity and responsibility')
on conflict (programme_key,subcategory_key) do update set
 programme_label=excluded.programme_label, subcategory_label=excluded.subcategory_label, active=true;

alter table public.perspective_contributions
  add column if not exists programme_key text,
  add column if not exists subcategory_key text,
  add column if not exists human_authorship_attested boolean not null default false,
  add column if not exists authorship_notice_version text,
  add column if not exists authorship_attested_at timestamptz,
  add column if not exists moderation_reason text;

alter table public.perspective_contributions
  drop constraint if exists perspective_contributions_programme_category_fk;
alter table public.perspective_contributions
  add constraint perspective_contributions_programme_pair_check check (
    (programme_key is null and subcategory_key is null)
    or (programme_key is not null and subcategory_key is not null)
  );
alter table public.perspective_contributions
  add constraint perspective_contributions_programme_category_fk
  foreign key (programme_key, subcategory_key)
  references public.programme_categories(programme_key, subcategory_key);

create index if not exists perspective_programme_feed_idx
  on public.perspective_contributions(programme_key,subcategory_key,published_at desc)
  where visibility='public' and moderation_status='published';

-- Public submissions must carry an explicit human-authorship attestation.
-- Existing pending submissions remain private from public queries and require review.
alter table public.perspective_contributions
  drop constraint if exists perspective_public_human_authorship_check;
alter table public.perspective_contributions
  add constraint perspective_public_human_authorship_check check (
    visibility <> 'public'
    or (human_authorship_attested=true
        and authorship_notice_version='human-authorship-v1'
        and authorship_attested_at is not null)
  ) not valid;

create table if not exists public.perspective_comments (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null references public.perspective_contributions(id) on delete cascade,
  parent_comment_id uuid references public.perspective_comments(id) on delete cascade,
  author_user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 2 and 5000),
  moderation_status text not null default 'pending_review'
    check (moderation_status in ('pending_review','published','hidden','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint perspective_comment_not_self_parent check (parent_comment_id is null or parent_comment_id <> id)
);
create index if not exists perspective_comments_contribution_idx
  on public.perspective_comments(contribution_id,created_at);
create index if not exists perspective_comments_author_idx
  on public.perspective_comments(author_user_id,created_at desc);
alter table public.perspective_comments enable row level security;
revoke all on public.perspective_comments from public,anon,authenticated;
grant select,insert,update,delete on public.perspective_comments to authenticated;
grant select on public.perspective_comments to anon;
create policy "Read published comments on published contributions"
on public.perspective_comments for select to anon,authenticated
using (moderation_status='published' and exists (
  select 1 from public.perspective_contributions p
  where p.id=contribution_id and p.visibility='public' and p.moderation_status='published'
));
create policy "Authors read own comments"
on public.perspective_comments for select to authenticated
using (author_user_id=(select auth.uid()));
create policy "Authors submit comments for review"
on public.perspective_comments for insert to authenticated
with check (
  author_user_id=(select auth.uid())
  and moderation_status='pending_review'
  and exists (
    select 1 from public.perspective_contributions p
    where p.id=contribution_id and p.visibility='public' and p.moderation_status='published'
  )
  and (parent_comment_id is null or exists (
    select 1 from public.perspective_comments parent
    where parent.id=parent_comment_id and parent.contribution_id=contribution_id
      and parent.parent_comment_id is null and parent.moderation_status='published'
  ))
);
create policy "Comment authors edit own pending comments"
on public.perspective_comments for update to authenticated
using (author_user_id=(select auth.uid()) and moderation_status='pending_review')
with check (author_user_id=(select auth.uid()) and moderation_status='pending_review');
create policy "Comment authors delete own comments"
on public.perspective_comments for delete to authenticated
using (author_user_id=(select auth.uid()));
create policy "Moderators manage comment review"
on public.perspective_comments for all to authenticated
using ((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true')
with check ((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

create table if not exists public.perspective_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references auth.users(id) on delete cascade,
  contribution_id uuid references public.perspective_contributions(id) on delete cascade,
  comment_id uuid references public.perspective_comments(id) on delete cascade,
  reason text not null check (reason in ('harassment','privacy','threat','spam','misinformation','copyright','other')),
  details text check (details is null or char_length(details)<=2000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  constraint perspective_report_exactly_one_target check (
    (contribution_id is not null)::integer + (comment_id is not null)::integer = 1
  )
);
create index if not exists perspective_reports_status_idx
  on public.perspective_reports(status,created_at);
alter table public.perspective_reports enable row level security;
revoke all on public.perspective_reports from public,anon,authenticated;
grant select,insert,update on public.perspective_reports to authenticated;
create policy "Users submit reports"
on public.perspective_reports for insert to authenticated
with check (reporter_user_id=(select auth.uid()) and status='open');
create policy "Users read own reports"
on public.perspective_reports for select to authenticated
using (reporter_user_id=(select auth.uid()));
create policy "Moderators manage reports"
on public.perspective_reports for all to authenticated
using ((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true')
with check ((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

create table if not exists public.perspective_moderation_events (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid references public.perspective_contributions(id) on delete cascade,
  comment_id uuid references public.perspective_comments(id) on delete cascade,
  moderator_user_id uuid not null references auth.users(id) on delete restrict,
  decision text not null,
  reason text not null check (char_length(btrim(reason)) between 3 and 2000),
  created_at timestamptz not null default now(),
  constraint perspective_moderation_event_exactly_one_target check (
    (contribution_id is not null)::integer + (comment_id is not null)::integer = 1
  )
);
create index if not exists perspective_moderation_events_contribution_idx
  on public.perspective_moderation_events(contribution_id,created_at desc);
alter table public.perspective_moderation_events enable row level security;
revoke all on public.perspective_moderation_events from public,anon,authenticated;
grant select,insert on public.perspective_moderation_events to authenticated;
create policy "Moderators read moderation events"
on public.perspective_moderation_events for select to authenticated
using ((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');
create policy "Moderators append moderation events"
on public.perspective_moderation_events for insert to authenticated
with check (moderator_user_id=(select auth.uid())
  and (auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

comment on table public.programme_categories is 'Controlled ZAKYRON programme and subcategory taxonomy.';
comment on table public.perspective_comments is 'Human-reviewed discussion comments on published Human Perspectives contributions.';
comment on table public.perspective_reports is 'User-submitted safety and rights reports for Human Perspectives.';
comment on table public.perspective_moderation_events is 'Append-only moderator decision history for Human Perspectives.';

-- Store the editorial reason with the decision and append an audit event atomically.
create or replace function public.record_perspective_moderation_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.moderation_status is distinct from new.moderation_status
     and (auth.jwt()->'app_metadata'->>'zakyron_moderator')='true' then
    insert into public.perspective_moderation_events(
      contribution_id, moderator_user_id, decision, reason
    ) values (
      new.id, (select auth.uid()), new.moderation_status,
      coalesce(nullif(btrim(new.moderation_reason),''),'No reason supplied')
    );
  end if;
  return new;
end;
$$;
drop trigger if exists perspective_moderation_audit on public.perspective_contributions;
create trigger perspective_moderation_audit
after update of moderation_status on public.perspective_contributions
for each row execute function public.record_perspective_moderation_event();
