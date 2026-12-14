-- Authorised Atlas event review.
-- Reviewers must be granted app_metadata.atlas_reviewer=true out of band by an administrator.
-- No public or ordinary account can promote a self-reported event.

create table public.atlas_event_reviews (
  id uuid primary key default gen_random_uuid(),
  life_event_id uuid not null references public.life_events(id) on delete restrict,
  reviewer_user_id uuid references auth.users(id) on delete restrict,
  decision text not null check (decision in ('under_review','verified','rejected')),
  review_note text not null check (char_length(trim(review_note)) between 20 and 2000),
  reviewed_at timestamptz not null default now()
);
create index atlas_event_reviews_event_idx on public.atlas_event_reviews(life_event_id, reviewed_at desc);
alter table public.atlas_event_reviews enable row level security;
revoke all on public.atlas_event_reviews from anon, authenticated;

create or replace function public.protect_life_event_review_fields()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and coalesce(current_setting('app.atlas_review_authorized', true), 'false') <> 'true' then
    if tg_op = 'INSERT' then
      if (new.verification_status <> 'unreviewed'
          and not (new.event_type = 'death_report' and new.verification_status = 'reported'))
         or new.reviewed_at is not null
         or new.reviewed_by is not null
         or new.review_note is not null then
        raise exception 'Event verification requires an authorised review process';
      end if;
    else
      if new.verification_status is distinct from old.verification_status
         or new.reviewed_at is distinct from old.reviewed_at
         or new.reviewed_by is distinct from old.reviewed_by
         or new.review_note is distinct from old.review_note then
        raise exception 'Event verification requires an authorised review process';
      end if;
    end if;
  end if;
  if new.event_type = 'death_report' and new.verification_status = 'verified'
     and (new.reviewed_at is null or new.reviewed_by is null) then
    raise exception 'A verified death requires a recorded human review';
  end if;
  return new;
end;
$$;
revoke all on function public.protect_life_event_review_fields() from public, anon, authenticated;

create or replace function public.protect_record_verification_fields()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and coalesce(current_setting('app.atlas_review_authorized', true), 'false') <> 'true' then
    if new.life_status is distinct from old.life_status
       or new.evidence_class is distinct from old.evidence_class
       or new.archived_at is distinct from old.archived_at then
      raise exception 'Verification and archival state require an authorised review process';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.protect_record_verification_fields() from public, anon, authenticated;

-- The foundation grant migration intentionally revoked all client evidence
-- access. Restore only the two statements required by the private owner workflow
-- and reviewer queue; RLS policies above and in the foundation remain decisive.
grant select, insert on public.evidence_items to authenticated;

create policy "Atlas reviewers read event review queue"
  on public.life_events for select to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'atlas_reviewer', 'false') = 'true'
    and event_type in ('birth','death_report')
  );
create policy "Atlas reviewers read submitted event evidence"
  on public.evidence_items for select to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'atlas_reviewer', 'false') = 'true'
    and life_event_id is not null
    and exists (
      select 1 from public.life_events e
      where e.id = evidence_items.life_event_id
        and e.event_type in ('birth','death_report')
    )
  );

create or replace function public.protect_verified_life_event_content()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.verification_status = 'verified'
       and coalesce(auth.role(), '') <> 'service_role'
       and coalesce(current_setting('app.atlas_review_authorized', true), 'false') <> 'true' then
      raise exception 'A verified Atlas event cannot be deleted directly; request a correction';
    end if;
    return old;
  end if;

  if old.verification_status = 'verified'
     and coalesce(auth.role(), '') <> 'service_role'
     and coalesce(current_setting('app.atlas_review_authorized', true), 'false') <> 'true'
     and (
       new.event_type is distinct from old.event_type
       or new.title is distinct from old.title
       or new.description is distinct from old.description
       or new.occurred_on is distinct from old.occurred_on
       or new.date_precision is distinct from old.date_precision
       or new.place_label is distinct from old.place_label
       or new.location_kind is distinct from old.location_kind
       or new.location_precision is distinct from old.location_precision
       or new.location_latitude is distinct from old.location_latitude
       or new.location_longitude is distinct from old.location_longitude
     ) then
    raise exception 'A verified Atlas event must be corrected through the authorised review process';
  end if;
  return new;
end;
$$;
drop trigger if exists life_events_protect_verified_content on public.life_events;
create trigger life_events_protect_verified_content
before update or delete on public.life_events
for each row execute function public.protect_verified_life_event_content();
revoke all on function public.protect_verified_life_event_content() from public, anon, authenticated;

create or replace function public.review_life_event(
  p_event_id uuid,
  p_decision text,
  p_review_note text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.life_events%rowtype;
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'atlas_reviewer', 'false') <> 'true'
     or auth.uid() is null then
    raise exception 'Atlas reviewer permission is required';
  end if;
  if p_decision not in ('under_review','verified','rejected') then
    raise exception 'Choose a valid review decision';
  end if;
  if p_review_note is null or char_length(trim(p_review_note)) < 20
     or char_length(p_review_note) > 2000 then
    raise exception 'A review note of at least 20 characters is required';
  end if;

  select * into v_event
  from public.life_events
  where id = p_event_id
    and event_type in ('birth','death_report')
  for update;
  if not found then raise exception 'The event is not available for review'; end if;
  if v_event.verification_status in ('verified','rejected') then
    raise exception 'This event has already received a final decision';
  end if;
  if p_decision = 'verified'
     and not exists (
       select 1 from public.evidence_items evidence
       where evidence.life_event_id = v_event.id
     ) then
    raise exception 'A birth or death event requires at least one recorded evidence item before verification';
  end if;

  perform set_config('app.atlas_review_authorized', 'true', true);

  update public.life_events
  set verification_status = p_decision,
      reviewed_at = now(),
      reviewed_by = auth.uid(),
      review_note = trim(p_review_note)
  where id = v_event.id;

  insert into public.atlas_event_reviews(life_event_id, reviewer_user_id, decision, review_note)
  values (v_event.id, auth.uid(), p_decision, trim(p_review_note));

  if v_event.event_type = 'death_report' and p_decision = 'verified' then
    update public.human_records
    set life_status = 'death_verified'
    where id = v_event.record_id;
  end if;

  if p_decision in ('verified','rejected') then
    perform public.refresh_public_atlas_aggregates();
  end if;

  return 'The event review decision was recorded.';
end;
$$;
revoke all on function public.review_life_event(uuid, text, text) from public, anon;
grant execute on function public.review_life_event(uuid, text, text) to authenticated;

comment on table public.atlas_event_reviews is
  'Private append-only reviewer decisions. Access is mediated by the review RPC and service role.';
comment on function public.review_life_event(uuid, text, text) is
  'Reviewer-only decision workflow. Death reports require an evidence item and do not change status until a reviewer verifies them.';
