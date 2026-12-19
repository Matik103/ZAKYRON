-- Human Perspectives Phase 4: structured proposals, lifecycle, and curated collections.
-- perspective_contributions remains the canonical owner, visibility, and moderation record.

create table if not exists public.perspective_proposal_details (
  contribution_id uuid primary key references public.perspective_contributions(id) on delete cascade,
  problem text not null check (char_length(btrim(problem)) between 20 and 6000),
  proposed_approach text not null check (char_length(btrim(proposed_approach)) between 20 and 8000),
  intended_beneficiaries text check (intended_beneficiaries is null or char_length(intended_beneficiaries) <= 4000),
  tradeoffs_and_risks text check (tradeoffs_and_risks is null or char_length(tradeoffs_and_risks) <= 5000),
  evidence_references text check (evidence_references is null or char_length(evidence_references) <= 4000),
  feedback_requested text check (feedback_requested is null or char_length(feedback_requested) <= 2000),
  lifecycle_status text not null default 'exploring'
    check (lifecycle_status in ('exploring','discussing','researching','testing','concluded','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.perspective_thematic_collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) between 3 and 80),
  title text not null check (char_length(btrim(title)) between 3 and 120),
  description text not null check (char_length(btrim(description)) between 10 and 1000),
  topic text not null,
  published boolean not null default false,
  display_order integer not null default 0,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists perspective_collections_published_idx
  on public.perspective_thematic_collections(display_order, title)
  where published;

create table if not exists public.perspective_thematic_collection_items (
  collection_id uuid not null references public.perspective_thematic_collections(id) on delete cascade,
  contribution_id uuid not null references public.perspective_contributions(id) on delete cascade,
  display_order integer not null default 0,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (collection_id, contribution_id)
);
create index if not exists perspective_collection_items_contribution_idx
  on public.perspective_thematic_collection_items(contribution_id);

alter table public.perspective_proposal_details enable row level security;
alter table public.perspective_thematic_collections enable row level security;
alter table public.perspective_thematic_collection_items enable row level security;

revoke all on public.perspective_proposal_details from public, anon, authenticated;
revoke all on public.perspective_thematic_collections from public, anon, authenticated;
revoke all on public.perspective_thematic_collection_items from public, anon, authenticated;

grant select (
  contribution_id, problem, proposed_approach, intended_beneficiaries, tradeoffs_and_risks,
  evidence_references, feedback_requested, lifecycle_status, created_at, updated_at
) on public.perspective_proposal_details to anon, authenticated;

grant select (id, slug, title, description, topic, published, display_order, created_at, updated_at)
  on public.perspective_thematic_collections to anon, authenticated;
grant select (collection_id, contribution_id, display_order, created_at)
  on public.perspective_thematic_collection_items to anon, authenticated;

create or replace function public.is_perspective_editor()
returns boolean
language sql
stable
security invoker
set search_path=public
as $$
  select coalesce((select auth.jwt()->'app_metadata'->>'zakyron_moderator'), '') = 'true'
      or coalesce((select auth.jwt()->'app_metadata'->>'zakyron_editor'), '') = 'true';
$$;
revoke all on function public.is_perspective_editor() from public, anon;
grant execute on function public.is_perspective_editor() to authenticated;

create policy "Public reads published proposal details"
on public.perspective_proposal_details for select to anon, authenticated
using (
  exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id
      and p.contribution_type = 'proposal'
      and p.visibility = 'public'
      and p.moderation_status = 'published'
  )
);

create policy "Owners read own proposal details"
on public.perspective_proposal_details for select to authenticated
using (
  exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id
      and p.owner_user_id = (select auth.uid())
  )
);

create policy "Editors read all proposal details"
on public.perspective_proposal_details for select to authenticated
using ((select public.is_perspective_editor()));

create policy "Public reads published collections"
on public.perspective_thematic_collections for select to anon, authenticated
using (published = true);

create policy "Editors read all collections"
on public.perspective_thematic_collections for select to authenticated
using ((select public.is_perspective_editor()));

create policy "Public reads published collection items for published proposals"
on public.perspective_thematic_collection_items for select to anon, authenticated
using (
  exists (
    select 1 from public.perspective_thematic_collections c
    where c.id = collection_id and c.published = true
  )
  and exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id
      and p.contribution_type = 'proposal'
      and p.visibility = 'public'
      and p.moderation_status = 'published'
  )
);

create policy "Editors read all collection items"
on public.perspective_thematic_collection_items for select to authenticated
using ((select public.is_perspective_editor()));

create or replace function public.set_perspective_proposal_updated_at()
returns trigger
language plpgsql
set search_path=public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists perspective_proposal_details_updated_at on public.perspective_proposal_details;
create trigger perspective_proposal_details_updated_at
before update on public.perspective_proposal_details
for each row execute function public.set_perspective_proposal_updated_at();

drop trigger if exists perspective_thematic_collections_updated_at on public.perspective_thematic_collections;
create trigger perspective_thematic_collections_updated_at
before update on public.perspective_thematic_collections
for each row execute function public.set_perspective_proposal_updated_at();

create or replace function public.protect_perspective_proposal_details()
returns trigger
language plpgsql
security invoker
set search_path=public
as $$
begin
  if not exists (
    select 1 from public.perspective_contributions p
    where p.id = new.contribution_id and p.contribution_type = 'proposal'
  ) then
    raise exception 'Proposal details must belong to a proposal contribution';
  end if;
  if tg_op = 'UPDATE' and new.contribution_id is distinct from old.contribution_id then
    raise exception 'Proposal identity cannot be changed';
  end if;
  if tg_op = 'UPDATE'
     and current_user not in ('postgres', 'supabase_admin', 'service_role')
     and new.lifecycle_status is distinct from old.lifecycle_status then
    raise exception 'Proposal lifecycle changes must use the authorized transition functions';
  end if;
  return new;
end;
$$;

drop trigger if exists perspective_proposal_details_protect on public.perspective_proposal_details;
create trigger perspective_proposal_details_protect
before insert or update on public.perspective_proposal_details
for each row execute function public.protect_perspective_proposal_details();

create or replace function public.perspective_proposal_topic_ok(p_topic text)
returns boolean
language sql
immutable
set search_path=public
as $$
  select p_topic in (
    'Human dignity and rights','Society and governance','Education and learning','Health and wellbeing',
    'Work and economic life','Family and relationships','Culture and identity','Science and technology',
    'Environment and future generations','Philosophy and meaning','Peace and conflict','Community and belonging'
  );
$$;

create or replace function public.perspective_proposal_body(
  p_problem text, p_proposed_approach text, p_intended_beneficiaries text,
  p_tradeoffs_and_risks text, p_evidence_references text, p_feedback_requested text
) returns text
language sql
immutable
set search_path=public
as $$
  select left(concat_ws(
    E'\n\n',
    'Problem or opportunity: ' || btrim(p_problem),
    'Proposed approach: ' || btrim(p_proposed_approach),
    case when nullif(btrim(coalesce(p_intended_beneficiaries, '')), '') is null then null
         else 'Intended beneficiaries: ' || btrim(p_intended_beneficiaries) end,
    case when nullif(btrim(coalesce(p_tradeoffs_and_risks, '')), '') is null then null
         else 'Trade-offs and risks: ' || btrim(p_tradeoffs_and_risks) end,
    case when nullif(btrim(coalesce(p_evidence_references, '')), '') is null then null
         else 'Evidence and references: ' || btrim(p_evidence_references) end,
    case when nullif(btrim(coalesce(p_feedback_requested, '')), '') is null then null
         else 'Feedback requested: ' || btrim(p_feedback_requested) end
  ), 20000);
$$;

alter table public.perspective_moderation_audit
  drop constraint if exists perspective_moderation_audit_target_type_check;
alter table public.perspective_moderation_audit
  add constraint perspective_moderation_audit_target_type_check
  check (target_type in ('contribution','comment','report','appeal','proposal','collection'));

create or replace function public.record_perspective_proposal_audit(
  p_target_type text, p_target_id uuid, p_action text, p_reason text default null
) returns void
language plpgsql
security definer
set search_path=public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if coalesce(p_target_type, '') not in ('proposal', 'collection')
     or nullif(btrim(coalesce(p_action, '')), '') is null then
    raise exception 'Invalid proposal audit event';
  end if;
  if p_target_type = 'proposal' and not exists (
    select 1 from public.perspective_proposal_details where contribution_id = p_target_id
  ) then
    raise exception 'Proposal audit target not found';
  end if;
  if p_target_type = 'collection' and not exists (
    select 1 from public.perspective_thematic_collections where id = p_target_id
  ) then
    raise exception 'Collection audit target not found';
  end if;
  insert into public.perspective_moderation_audit(target_type, target_id, actor_user_id, action, reason)
  values (p_target_type, p_target_id, auth.uid(), left(p_action, 80), left(p_reason, 2000));
end;
$$;
revoke all on function public.record_perspective_proposal_audit(text, uuid, text, text) from public, anon, authenticated;

create or replace function public.create_own_perspective_proposal(
  p_title text,
  p_topic text,
  p_public_display_name text,
  p_problem text,
  p_proposed_approach text,
  p_intended_beneficiaries text,
  p_tradeoffs_and_risks text,
  p_evidence_references text,
  p_feedback_requested text,
  p_visibility text,
  p_confirm_public boolean
) returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
  new_id uuid;
  clean_title text := btrim(coalesce(p_title, ''));
  clean_problem text := btrim(coalesce(p_problem, ''));
  clean_approach text := btrim(coalesce(p_proposed_approach, ''));
  visibility text := coalesce(p_visibility, 'private');
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if char_length(clean_title) not between 3 and 180
     or char_length(clean_problem) not between 20 and 6000
     or char_length(clean_approach) not between 20 and 8000 then
    raise exception 'Title, problem, or proposed approach is outside the allowed length';
  end if;
  if not public.perspective_proposal_topic_ok(p_topic) then
    raise exception 'Choose a valid topic';
  end if;
  if visibility not in ('private', 'public') then
    raise exception 'Choose a valid visibility';
  end if;
  if visibility = 'public' and coalesce(p_confirm_public, false) is not true then
    raise exception 'Public proposals require explicit publication confirmation';
  end if;

  insert into public.perspective_contributions(
    owner_user_id, contribution_type, title, body, topic, visibility, moderation_status,
    public_display_name, publication_notice_version, publication_confirmed_at
  ) values (
    auth.uid(),
    'proposal',
    clean_title,
    public.perspective_proposal_body(
      clean_problem, clean_approach, p_intended_beneficiaries, p_tradeoffs_and_risks,
      p_evidence_references, p_feedback_requested
    ),
    p_topic,
    visibility,
    case when visibility = 'public' then 'pending_review' else 'draft' end,
    case when visibility = 'public'
      then coalesce(nullif(btrim(coalesce(p_public_display_name, '')), ''), 'A ZAKYRON contributor')
      else null end,
    case when visibility = 'public' then 'human-perspectives-publication-v1' else null end,
    case when visibility = 'public' then now() else null end
  ) returning id into new_id;

  insert into public.perspective_proposal_details(
    contribution_id, problem, proposed_approach, intended_beneficiaries, tradeoffs_and_risks,
    evidence_references, feedback_requested, lifecycle_status
  ) values (
    new_id,
    clean_problem,
    clean_approach,
    nullif(btrim(coalesce(p_intended_beneficiaries, '')), ''),
    nullif(btrim(coalesce(p_tradeoffs_and_risks, '')), ''),
    nullif(btrim(coalesce(p_evidence_references, '')), ''),
    nullif(btrim(coalesce(p_feedback_requested, '')), ''),
    'exploring'
  );

  return new_id;
end;
$$;
revoke all on function public.create_own_perspective_proposal(text,text,text,text,text,text,text,text,text,text,boolean) from public, anon;
grant execute on function public.create_own_perspective_proposal(text,text,text,text,text,text,text,text,text,text,boolean) to authenticated;

create or replace function public.update_own_perspective_proposal(
  p_contribution_id uuid,
  p_title text,
  p_topic text,
  p_public_display_name text,
  p_problem text,
  p_proposed_approach text,
  p_intended_beneficiaries text,
  p_tradeoffs_and_risks text,
  p_evidence_references text,
  p_feedback_requested text
) returns text
language plpgsql
security definer
set search_path=public
as $$
declare
  current_row public.perspective_contributions%rowtype;
  next_version integer;
  clean_title text := btrim(coalesce(p_title, ''));
  clean_problem text := btrim(coalesce(p_problem, ''));
  clean_approach text := btrim(coalesce(p_proposed_approach, ''));
  next_body text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  select * into current_row
  from public.perspective_contributions
  where id = p_contribution_id
    and owner_user_id = auth.uid()
    and contribution_type = 'proposal'
  for update;
  if not found then
    raise exception 'Proposal not found';
  end if;
  if current_row.moderation_status in ('hidden', 'removed') then
    raise exception 'This proposal cannot be edited while restricted; submit an appeal';
  end if;
  if char_length(clean_title) not between 3 and 180
     or char_length(clean_problem) not between 20 and 6000
     or char_length(clean_approach) not between 20 and 8000 then
    raise exception 'Title, problem, or proposed approach is outside the allowed length';
  end if;
  if not public.perspective_proposal_topic_ok(p_topic) then
    raise exception 'Choose a valid topic';
  end if;

  next_body := public.perspective_proposal_body(
    clean_problem, clean_approach, p_intended_beneficiaries, p_tradeoffs_and_risks,
    p_evidence_references, p_feedback_requested
  );

  select coalesce(max(version_number), 0) + 1 into next_version
  from public.perspective_contribution_revisions
  where contribution_id = p_contribution_id;

  insert into public.perspective_contribution_revisions(
    contribution_id, owner_user_id, version_number, title, body, topic, visibility, moderation_status
  ) values (
    current_row.id, current_row.owner_user_id, next_version, current_row.title, current_row.body,
    current_row.topic, current_row.visibility, current_row.moderation_status
  );

  update public.perspective_contributions
  set title = clean_title,
      body = next_body,
      topic = p_topic,
      public_display_name = case
        when current_row.visibility = 'public'
          then coalesce(nullif(btrim(coalesce(p_public_display_name, '')), ''), current_row.public_display_name, 'A ZAKYRON contributor')
        else current_row.public_display_name
      end,
      moderation_status = case
        when current_row.visibility = 'public' then 'pending_review'
        else 'draft'
      end,
      published_at = null
  where id = p_contribution_id;

  update public.perspective_proposal_details
  set problem = clean_problem,
      proposed_approach = clean_approach,
      intended_beneficiaries = nullif(btrim(coalesce(p_intended_beneficiaries, '')), ''),
      tradeoffs_and_risks = nullif(btrim(coalesce(p_tradeoffs_and_risks, '')), ''),
      evidence_references = nullif(btrim(coalesce(p_evidence_references, '')), ''),
      feedback_requested = nullif(btrim(coalesce(p_feedback_requested, '')), '')
  where contribution_id = p_contribution_id;

  return case when current_row.visibility = 'public' then 'updated_pending_review' else 'updated_private' end;
end;
$$;
revoke all on function public.update_own_perspective_proposal(uuid,text,text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.update_own_perspective_proposal(uuid,text,text,text,text,text,text,text,text,text) to authenticated;

create or replace function public.transition_own_perspective_proposal(
  p_contribution_id uuid,
  p_next_status text
) returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  current_status text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_next_status not in ('exploring','discussing','researching','testing','concluded','archived') then
    raise exception 'Invalid proposal lifecycle status';
  end if;

  select d.lifecycle_status into current_status
  from public.perspective_proposal_details d
  join public.perspective_contributions p on p.id = d.contribution_id
  where d.contribution_id = p_contribution_id
    and p.owner_user_id = auth.uid()
    and p.contribution_type = 'proposal'
  for update of d;
  if not found then
    raise exception 'Proposal not found';
  end if;
  if current_status = p_next_status then
    return;
  end if;

  if not (
    (current_status = 'exploring' and p_next_status in ('discussing', 'researching', 'archived'))
    or (current_status = 'discussing' and p_next_status in ('researching', 'testing', 'concluded', 'archived'))
    or (current_status = 'researching' and p_next_status in ('discussing', 'testing', 'concluded', 'archived'))
    or (current_status = 'testing' and p_next_status in ('researching', 'concluded', 'archived'))
    or (current_status = 'concluded' and p_next_status = 'archived')
  ) then
    raise exception 'Lifecycle transition from % to % is not permitted for proposal owners', current_status, p_next_status;
  end if;

  update public.perspective_proposal_details
  set lifecycle_status = p_next_status
  where contribution_id = p_contribution_id;

  perform public.record_perspective_proposal_audit('proposal', p_contribution_id, 'lifecycle:' || p_next_status, 'author');
end;
$$;
revoke all on function public.transition_own_perspective_proposal(uuid, text) from public, anon;
grant execute on function public.transition_own_perspective_proposal(uuid, text) to authenticated;

create or replace function public.moderate_perspective_proposal_lifecycle(
  p_contribution_id uuid,
  p_next_status text,
  p_reason text default null
) returns void
language plpgsql
security definer
set search_path=public
as $$
begin
  if auth.uid() is null or not public.is_perspective_editor() then
    raise exception 'Editor authorization required';
  end if;
  if p_next_status not in ('exploring','discussing','researching','testing','concluded','archived') then
    raise exception 'Invalid proposal lifecycle status';
  end if;
  if not exists (
    select 1 from public.perspective_proposal_details d
    join public.perspective_contributions p on p.id = d.contribution_id
    where d.contribution_id = p_contribution_id and p.contribution_type = 'proposal'
  ) then
    raise exception 'Proposal not found';
  end if;

  update public.perspective_proposal_details
  set lifecycle_status = p_next_status
  where contribution_id = p_contribution_id;

  perform public.record_perspective_proposal_audit(
    'proposal', p_contribution_id, 'lifecycle:' || p_next_status, p_reason
  );
end;
$$;
revoke all on function public.moderate_perspective_proposal_lifecycle(uuid, text, text) from public, anon;
grant execute on function public.moderate_perspective_proposal_lifecycle(uuid, text, text) to authenticated;

create or replace function public.save_perspective_thematic_collection(
  p_slug text,
  p_title text,
  p_description text,
  p_topic text,
  p_published boolean default false,
  p_display_order integer default 0,
  p_collection_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
  collection_id uuid;
  clean_slug text := lower(btrim(coalesce(p_slug, '')));
begin
  if auth.uid() is null or not public.is_perspective_editor() then
    raise exception 'Editor authorization required';
  end if;
  if clean_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' or char_length(clean_slug) not between 3 and 80 then
    raise exception 'Choose a valid collection slug';
  end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 3 and 120
     or char_length(btrim(coalesce(p_description, ''))) not between 10 and 1000 then
    raise exception 'Collection title or description is outside the allowed length';
  end if;
  if not public.perspective_proposal_topic_ok(p_topic) then
    raise exception 'Choose a valid topic';
  end if;

  if p_collection_id is not null and exists (
    select 1
    from public.perspective_thematic_collections c
    join public.perspective_thematic_collection_items i on i.collection_id = c.id
    join public.perspective_contributions p on p.id = i.contribution_id
    where c.id = p_collection_id
      and coalesce(p_published, c.published) = true
      and (p.contribution_type <> 'proposal' or p.visibility <> 'public' or p.moderation_status <> 'published')
  ) then
    raise exception 'A collection can be published only when every item is an approved public proposal';
  end if;

  if p_collection_id is null then
    insert into public.perspective_thematic_collections(
      slug, title, description, topic, published, display_order, created_by
    ) values (
      clean_slug, btrim(p_title), btrim(p_description), p_topic, coalesce(p_published, false),
      coalesce(p_display_order, 0), auth.uid()
    ) returning id into collection_id;
  else
    update public.perspective_thematic_collections
    set slug = clean_slug,
        title = btrim(p_title),
        description = btrim(p_description),
        topic = p_topic,
        published = coalesce(p_published, published),
        display_order = coalesce(p_display_order, display_order)
    where id = p_collection_id
    returning id into collection_id;
    if collection_id is null then
      raise exception 'Collection not found';
    end if;
  end if;

  perform public.record_perspective_proposal_audit(
    'collection', collection_id, case when coalesce(p_published, false) then 'publish' else 'save' end, clean_slug
  );
  return collection_id;
end;
$$;
revoke all on function public.save_perspective_thematic_collection(text,text,text,text,boolean,integer,uuid) from public, anon;
grant execute on function public.save_perspective_thematic_collection(text,text,text,text,boolean,integer,uuid) to authenticated;

create or replace function public.add_perspective_thematic_collection_item(
  p_collection_id uuid,
  p_contribution_id uuid,
  p_display_order integer default 0
) returns void
language plpgsql
security definer
set search_path=public
as $$
begin
  if auth.uid() is null or not public.is_perspective_editor() then
    raise exception 'Editor authorization required';
  end if;
  if not exists (select 1 from public.perspective_thematic_collections where id = p_collection_id) then
    raise exception 'Collection not found';
  end if;
  if not exists (
    select 1 from public.perspective_contributions
    where id = p_contribution_id
      and contribution_type = 'proposal'
      and visibility = 'public'
      and moderation_status = 'published'
  ) then
    raise exception 'Collections may include only published public proposals';
  end if;
  if exists (
    select 1 from public.perspective_thematic_collections c
    where c.id = p_collection_id and c.published = true
  ) and not exists (
    select 1 from public.perspective_contributions p
    where p.id = p_contribution_id
      and p.contribution_type = 'proposal'
      and p.visibility = 'public'
      and p.moderation_status = 'published'
  ) then
    raise exception 'Published collections may contain only approved public proposals';
  end if;

  insert into public.perspective_thematic_collection_items(
    collection_id, contribution_id, display_order, created_by
  ) values (
    p_collection_id, p_contribution_id, coalesce(p_display_order, 0), auth.uid()
  )
  on conflict (collection_id, contribution_id)
  do update set display_order = excluded.display_order;

  perform public.record_perspective_proposal_audit('collection', p_collection_id, 'add-item', p_contribution_id::text);
end;
$$;
revoke all on function public.add_perspective_thematic_collection_item(uuid, uuid, integer) from public, anon;
grant execute on function public.add_perspective_thematic_collection_item(uuid, uuid, integer) to authenticated;

create or replace function public.remove_perspective_thematic_collection_item(
  p_collection_id uuid,
  p_contribution_id uuid
) returns void
language plpgsql
security definer
set search_path=public
as $$
begin
  if auth.uid() is null or not public.is_perspective_editor() then
    raise exception 'Editor authorization required';
  end if;
  delete from public.perspective_thematic_collection_items
  where collection_id = p_collection_id and contribution_id = p_contribution_id;
  perform public.record_perspective_proposal_audit('collection', p_collection_id, 'remove-item', p_contribution_id::text);
end;
$$;
revoke all on function public.remove_perspective_thematic_collection_item(uuid, uuid) from public, anon;
grant execute on function public.remove_perspective_thematic_collection_item(uuid, uuid) to authenticated;

create or replace function public.submit_own_perspective_proposal(
  p_contribution_id uuid,
  p_public_display_name text,
  p_confirm_public boolean
) returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  current_row public.perspective_contributions%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if coalesce(p_confirm_public, false) is not true then
    raise exception 'Public proposals require explicit publication confirmation';
  end if;

  select * into current_row
  from public.perspective_contributions
  where id = p_contribution_id
    and owner_user_id = auth.uid()
    and contribution_type = 'proposal'
  for update;
  if not found then
    raise exception 'Proposal not found';
  end if;
  if current_row.visibility <> 'private'
     or current_row.moderation_status not in ('draft', 'returned') then
    raise exception 'Only a private proposal draft can be submitted for review';
  end if;

  update public.perspective_contributions
  set visibility = 'public',
      moderation_status = 'pending_review',
      public_display_name = coalesce(nullif(btrim(coalesce(p_public_display_name, '')), ''), 'A ZAKYRON contributor'),
      publication_notice_version = 'human-perspectives-publication-v1',
      publication_confirmed_at = now(),
      published_at = null
  where id = p_contribution_id;

  perform public.record_perspective_proposal_audit(
    'proposal', p_contribution_id, 'submit-public', 'owner confirmed publication notice'
  );
end;
$$;
revoke all on function public.submit_own_perspective_proposal(uuid, text, boolean) from public, anon;
grant execute on function public.submit_own_perspective_proposal(uuid, text, boolean) to authenticated;

create or replace function public.edit_own_perspective(
  p_contribution_id uuid, p_title text, p_body text, p_topic text
) returns text language plpgsql security definer set search_path=public as $$
declare
  current_row public.perspective_contributions%rowtype;
  next_version integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into current_row from public.perspective_contributions
    where id=p_contribution_id and owner_user_id=auth.uid() for update;
  if not found then raise exception 'Contribution not found'; end if;
  if current_row.contribution_type = 'proposal' then
    raise exception 'Use the proposal editor for structured proposals';
  end if;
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

comment on table public.perspective_proposal_details is 'Structured proposal fields for a contribution; public only when the parent proposal is published.';
comment on table public.perspective_thematic_collections is 'Human-curated proposal collections; editorial selections, not rankings.';
comment on table public.perspective_thematic_collection_items is 'Join table for curated collections; public reads require a published collection and published proposal.';
