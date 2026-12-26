-- Human Perspectives: contributor-controlled discussion pause/resume.
-- Closing a discussion does not remove or hide already-approved responses.

alter table public.perspective_contributions
  add column if not exists discussion_status text not null default 'open',
  add column if not exists discussion_closed_at timestamptz,
  add column if not exists discussion_closed_by uuid references auth.users(id) on delete set null;

alter table public.perspective_contributions
  drop constraint if exists perspective_contributions_discussion_status_check;

alter table public.perspective_contributions
  add constraint perspective_contributions_discussion_status_check
  check (discussion_status in ('open', 'closed'));

-- The discussion state is safe public metadata; owner identifiers remain private.
grant select (discussion_status) on public.perspective_contributions to anon;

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
  moderator boolean := coalesce((select auth.jwt()->'app_metadata'->>'zakyron_moderator'), '') = 'true';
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

  if contribution_row.owner_user_id is distinct from actor_id and not moderator then
    raise exception 'Only the contributor or an authorized moderator can change discussion status';
  end if;

  update public.perspective_contributions
  set discussion_status = p_status,
      discussion_closed_at = case when p_status = 'closed' then now() else null end,
      discussion_closed_by = case when p_status = 'closed' then actor_id else null end
  where id = p_contribution_id;
end;
$$;

revoke all on function public.set_perspective_discussion_status(uuid, text) from public, anon;
grant execute on function public.set_perspective_discussion_status(uuid, text) to authenticated;

create or replace function public.require_open_perspective_discussion()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.perspective_contributions p
    where p.id = new.contribution_id
      and p.visibility = 'public'
      and p.moderation_status = 'published'
      and p.discussion_status = 'open'
  ) then
    raise exception 'This discussion is closed to new responses';
  end if;
  return new;
end;
$$;

drop trigger if exists perspective_comments_require_open_discussion on public.perspective_comments;
create trigger perspective_comments_require_open_discussion
before insert on public.perspective_comments
for each row execute function public.require_open_perspective_discussion();

comment on column public.perspective_contributions.discussion_status
is 'Contributor-controlled discussion state; closing pauses new comments without hiding existing approved discussion.';
comment on function public.set_perspective_discussion_status(uuid, text)
is 'Allows a contribution owner or authorized moderator to open or close discussion on a published perspective.';
