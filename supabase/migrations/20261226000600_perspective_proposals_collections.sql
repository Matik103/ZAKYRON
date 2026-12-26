-- Structured proposals and staff-curated collections.
-- perspective_contributions remains the owner, visibility, and moderation record.
-- Collections are editorial selections, not rankings or endorsements.

create table if not exists public.perspective_proposal_details (
  contribution_id uuid primary key references public.perspective_contributions(id) on delete cascade,
  problem text not null check (char_length(btrim(problem)) between 20 and 6000),
  proposed_approach text not null check (char_length(btrim(proposed_approach)) between 20 and 8000),
  intended_beneficiaries text check (intended_beneficiaries is null or char_length(intended_beneficiaries) <= 4000),
  tradeoffs_and_risks text check (tradeoffs_and_risks is null or char_length(tradeoffs_and_risks) <= 5000),
  evidence_references text check (evidence_references is null or char_length(evidence_references) <= 4000),
  feedback_requested text check (feedback_requested is null or char_length(feedback_requested) <= 2000),
  lifecycle_status text not null default 'exploring'
    check (lifecycle_status in ('exploring', 'discussing', 'researching', 'testing', 'concluded', 'archived')),
  testing_evidence text check (testing_evidence is null or char_length(testing_evidence) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint perspective_proposal_testing_evidence check (
    lifecycle_status <> 'testing'
    or char_length(btrim(coalesce(testing_evidence, ''))) >= 20
  )
);

create table if not exists public.perspective_proposal_lifecycle_events (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null references public.perspective_contributions(id) on delete cascade,
  from_status text not null,
  to_status text not null,
  evidence_note text,
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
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

create table if not exists public.perspective_thematic_collection_items (
  collection_id uuid not null references public.perspective_thematic_collections(id) on delete cascade,
  contribution_id uuid not null references public.perspective_contributions(id) on delete cascade,
  display_order integer not null default 0,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (collection_id, contribution_id)
);

create table if not exists public.perspective_collection_events (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.perspective_thematic_collections(id) on delete cascade,
  decision text not null check (decision in ('created', 'updated', 'published', 'unpublished', 'item_added', 'item_removed')),
  reason text not null check (char_length(btrim(reason)) between 3 and 2000),
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.perspective_proposal_details enable row level security;
alter table public.perspective_proposal_lifecycle_events enable row level security;
alter table public.perspective_thematic_collections enable row level security;
alter table public.perspective_thematic_collection_items enable row level security;
alter table public.perspective_collection_events enable row level security;

revoke all on public.perspective_proposal_details from public, anon, authenticated;
revoke all on public.perspective_proposal_lifecycle_events from public, anon, authenticated;
revoke all on public.perspective_thematic_collections from public, anon, authenticated;
revoke all on public.perspective_thematic_collection_items from public, anon, authenticated;
revoke all on public.perspective_collection_events from public, anon, authenticated;

grant select (
  contribution_id, problem, proposed_approach, intended_beneficiaries, tradeoffs_and_risks,
  evidence_references, feedback_requested, lifecycle_status, testing_evidence, created_at, updated_at
) on public.perspective_proposal_details to anon, authenticated;
grant insert, update on public.perspective_proposal_details to authenticated;

grant select on public.perspective_proposal_lifecycle_events to authenticated;

grant select (id, slug, title, description, topic, published, display_order, created_at, updated_at)
  on public.perspective_thematic_collections to anon, authenticated;
grant select (collection_id, contribution_id, display_order, created_at)
  on public.perspective_thematic_collection_items to anon, authenticated;
grant select, insert, update, delete on public.perspective_thematic_collections to authenticated;
grant select, insert, update, delete on public.perspective_thematic_collection_items to authenticated;
grant select, insert on public.perspective_collection_events to authenticated;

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
    where p.id = contribution_id and p.owner_user_id = (select auth.uid())
  )
);

create policy "Moderators read proposal details"
on public.perspective_proposal_details for select to authenticated
using (public.is_zakyron_moderator());

create policy "Owners write own proposal details"
on public.perspective_proposal_details for insert to authenticated
with check (
  exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id
      and p.owner_user_id = (select auth.uid())
      and p.contribution_type = 'proposal'
      and p.moderation_status <> 'published'
  )
);

create policy "Owners update own unpublished proposal details"
on public.perspective_proposal_details for update to authenticated
using (
  exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id
      and p.owner_user_id = (select auth.uid())
      and p.moderation_status <> 'published'
  )
)
with check (
  exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id
      and p.owner_user_id = (select auth.uid())
      and p.contribution_type = 'proposal'
      and p.moderation_status <> 'published'
  )
);

create policy "Owners and moderators read proposal lifecycle history"
on public.perspective_proposal_lifecycle_events for select to authenticated
using (
  public.is_zakyron_moderator()
  or exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id and p.owner_user_id = (select auth.uid())
  )
);

create policy "Public reads published collections"
on public.perspective_thematic_collections for select to anon, authenticated
using (published = true);

create policy "Moderators manage collections"
on public.perspective_thematic_collections for all to authenticated
using (public.is_zakyron_moderator())
with check (public.is_zakyron_moderator());

create policy "Public reads items in published collections"
on public.perspective_thematic_collection_items for select to anon, authenticated
using (
  exists (
    select 1 from public.perspective_thematic_collections c
    where c.id = collection_id and c.published = true
  )
  and exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id
      and p.visibility = 'public'
      and p.moderation_status = 'published'
  )
);

create policy "Moderators manage collection items"
on public.perspective_thematic_collection_items for all to authenticated
using (public.is_zakyron_moderator())
with check (public.is_zakyron_moderator());

create policy "Moderators read collection audit"
on public.perspective_collection_events for select to authenticated
using (public.is_zakyron_moderator());

create policy "Moderators write collection audit"
on public.perspective_collection_events for insert to authenticated
with check (public.is_zakyron_moderator() and actor_user_id = (select auth.uid()));

create or replace function public.protect_perspective_proposal_details()
returns trigger
language plpgsql
security definer
set search_path = ''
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
  if tg_op = 'INSERT' then
    new.lifecycle_status := 'exploring';
    new.testing_evidence := null;
  elsif current_setting('zakyron.proposal_lifecycle', true) is distinct from 'on'
        and (
          new.lifecycle_status is distinct from old.lifecycle_status
          or new.testing_evidence is distinct from old.testing_evidence
        ) then
    raise exception 'Proposal lifecycle changes must use the authorized transition';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists perspective_proposal_details_protect on public.perspective_proposal_details;
create trigger perspective_proposal_details_protect
before insert or update on public.perspective_proposal_details
for each row execute function public.protect_perspective_proposal_details();

create or replace function public.transition_perspective_proposal(
  p_contribution_id uuid,
  p_status text,
  p_evidence text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  current_status text;
  owner_id uuid;
  allowed boolean := false;
begin
  if actor is null then
    raise exception 'Sign-in is required';
  end if;
  if p_status not in ('exploring', 'discussing', 'researching', 'testing', 'concluded', 'archived') then
    raise exception 'Choose a valid proposal stage';
  end if;

  select d.lifecycle_status, p.owner_user_id
    into current_status, owner_id
  from public.perspective_proposal_details d
  join public.perspective_contributions p on p.id = d.contribution_id
  where d.contribution_id = p_contribution_id
  for update;

  if current_status is null then
    raise exception 'Proposal not found';
  end if;
  if owner_id is distinct from actor and not public.is_zakyron_moderator() then
    raise exception 'Only the contributor or an authorized moderator can change this proposal stage';
  end if;
  if p_status = current_status then
    return;
  end if;

  allowed := (current_status, p_status) in (
    ('exploring', 'discussing'),
    ('discussing', 'exploring'),
    ('discussing', 'researching'),
    ('researching', 'discussing'),
    ('researching', 'testing'),
    ('testing', 'researching'),
    ('testing', 'concluded'),
    ('concluded', 'testing'),
    ('concluded', 'archived')
  );
  if not allowed and not (public.is_zakyron_moderator() and p_status = 'archived') then
    raise exception 'That proposal stage change is not allowed';
  end if;
  if p_status = 'testing' and char_length(btrim(coalesce(p_evidence, ''))) < 20 then
    raise exception 'A claim of real-world testing needs evidence or a description';
  end if;

  perform set_config('zakyron.proposal_lifecycle', 'on', true);
  update public.perspective_proposal_details
  set lifecycle_status = p_status,
      testing_evidence = case when p_status = 'testing' then btrim(p_evidence) else testing_evidence end
  where contribution_id = p_contribution_id;

  insert into public.perspective_proposal_lifecycle_events (
    contribution_id, from_status, to_status, evidence_note, actor_user_id
  ) values (
    p_contribution_id, current_status, p_status, nullif(btrim(coalesce(p_evidence, '')), ''), actor
  );
end;
$$;

create or replace function public.protect_perspective_collection_writes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  if actor is not null then
    if tg_op = 'INSERT' then
      new.created_by := actor;
    elsif new.created_by is distinct from old.created_by then
      raise exception 'Collection authorship cannot be changed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists perspective_collections_protect_writes on public.perspective_thematic_collections;
create trigger perspective_collections_protect_writes
before insert or update on public.perspective_thematic_collections
for each row execute function public.protect_perspective_collection_writes();

create or replace function public.protect_perspective_collection_publish()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.published and (
    tg_op = 'INSERT'
    or old.published is distinct from true
  ) and exists (
    select 1
    from public.perspective_thematic_collection_items i
    join public.perspective_contributions p on p.id = i.contribution_id
    where i.collection_id = new.id
      and (p.visibility <> 'public' or p.moderation_status <> 'published')
  ) then
    raise exception 'A published collection can include only published perspectives or proposals';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists perspective_collections_protect_publish on public.perspective_thematic_collections;
create trigger perspective_collections_protect_publish
before insert or update on public.perspective_thematic_collections
for each row execute function public.protect_perspective_collection_publish();

create or replace function public.protect_perspective_collection_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  collection_published boolean;
  actor uuid := (select auth.uid());
begin
  if actor is not null and tg_op = 'INSERT' then
    new.created_by := actor;
  end if;
  if not exists (
    select 1 from public.perspective_contributions p
    where p.id = new.contribution_id
      and p.visibility = 'public'
      and p.moderation_status = 'published'
  ) then
    raise exception 'Collections can include only published perspectives or proposals';
  end if;
  select published into collection_published
  from public.perspective_thematic_collections
  where id = new.collection_id;
  if collection_published is not true and collection_published is not false then
    raise exception 'Collection not found';
  end if;
  return new;
end;
$$;

drop trigger if exists perspective_collection_items_protect on public.perspective_thematic_collection_items;
create trigger perspective_collection_items_protect
before insert or update on public.perspective_thematic_collection_items
for each row execute function public.protect_perspective_collection_item();

revoke all on function public.transition_perspective_proposal(uuid, text, text) from public, anon;
grant execute on function public.transition_perspective_proposal(uuid, text, text) to authenticated;
revoke all on function public.protect_perspective_proposal_details() from public, anon, authenticated;
revoke all on function public.protect_perspective_collection_writes() from public, anon, authenticated;
revoke all on function public.protect_perspective_collection_publish() from public, anon, authenticated;
revoke all on function public.protect_perspective_collection_item() from public, anon, authenticated;

create policy "Owners delete own unpublished proposal details"
on public.perspective_proposal_details for delete to authenticated
using (
  exists (
    select 1 from public.perspective_contributions p
    where p.id = contribution_id
      and p.owner_user_id = (select auth.uid())
      and p.moderation_status <> 'published'
  )
);
grant delete on public.perspective_proposal_details to authenticated;

comment on table public.perspective_proposal_details is
  'Structured proposal fields. Publication does not imply ZAKYRON endorsement.';
comment on table public.perspective_thematic_collections is
  'Staff-curated thematic collections. Membership is editorial, not algorithmic.';
