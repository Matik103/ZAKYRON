-- Atomic second-review decision for Human Perspectives appeals.
-- The appeal and contribution transition commit together or roll back together.

create or replace function public.review_perspective_appeal(
  p_appeal_id uuid,
  p_contribution_id uuid,
  p_decision text,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  appeal_row public.perspective_appeals%rowtype;
  contribution_row public.perspective_contributions%rowtype;
  affected integer;
begin
  if (select auth.uid()) is null or not public.is_zakyron_moderator() then
    raise exception 'Moderator access is required';
  end if;

  if p_decision is null
     or p_decision not in ('upheld', 'overturned')
     or char_length(btrim(coalesce(p_reason, ''))) < 3
     or char_length(p_reason) > 2000 then
    raise exception 'A valid second-review decision and reason are required';
  end if;

  select * into appeal_row
  from public.perspective_appeals
  where id = p_appeal_id
    and contribution_id = p_contribution_id
    and status = 'open'
  for update;

  if not found then
    raise exception 'The open appeal could not be found or was already reviewed';
  end if;

  select * into contribution_row
  from public.perspective_contributions
  where id = p_contribution_id
  for update;

  if not found or contribution_row.moderation_status not in ('returned', 'hidden', 'removed') then
    raise exception 'The contribution is no longer eligible for this appeal decision';
  end if;

  update public.perspective_appeals
  set status = p_decision,
      review_reason = btrim(p_reason),
      reviewed_at = now()
  where id = p_appeal_id
    and status = 'open';

  get diagnostics affected = row_count;
  if affected <> 1 then
    raise exception 'The appeal could not be updated';
  end if;

  if p_decision = 'overturned' then
    update public.perspective_contributions
    set moderation_status = 'pending_review',
        visibility = 'public',
        moderation_reason = btrim(p_reason)
    where id = p_contribution_id
      and moderation_status in ('returned', 'hidden', 'removed');

    get diagnostics affected = row_count;
    if affected <> 1 then
      raise exception 'The contribution could not be restored to review';
    end if;
  end if;
end;
$$;

revoke all on function public.review_perspective_appeal(uuid, uuid, text, text) from public, anon;
grant execute on function public.review_perspective_appeal(uuid, uuid, text, text) to authenticated;

comment on function public.review_perspective_appeal(uuid, uuid, text, text)
is 'Atomically records a moderator appeal decision and, when overturned, returns the contribution to pending human review.';
