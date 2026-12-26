-- Harden Legacy & Continuity after the release foundation.
-- Revoked designations stay revoked. Queue and redemption recheck the same
-- private-item rules used when an owner selects material. Recipient resolution
-- remains service-role only.

alter table public.legacy_recipients
  drop constraint if exists legacy_recipient_relationship_length;
alter table public.legacy_recipients
  add constraint legacy_recipient_relationship_length
  check (
    relationship_label is null
    or char_length(btrim(relationship_label)) between 1 and 80
  );

create or replace function public.protect_legacy_recipient_writes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.record_id is distinct from old.record_id
      or new.owner_user_id is distinct from old.owner_user_id
      or new.email is distinct from old.email then
      raise exception 'A trusted-recipient designation cannot change its record, owner, or email';
    end if;
    if old.status = 'revoked' and new.status is distinct from 'revoked' then
      raise exception 'A revoked trusted recipient cannot be reactivated';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists legacy_recipients_protect_writes on public.legacy_recipients;
create trigger legacy_recipients_protect_writes
before update on public.legacy_recipients
for each row execute function public.protect_legacy_recipient_writes();

create or replace function public.protect_legacy_rule_writes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.record_id is distinct from old.record_id
      or new.owner_user_id is distinct from old.owner_user_id
      or new.recipient_id is distinct from old.recipient_id then
      raise exception 'A release instruction cannot change its record, owner, or recipient';
    end if;
    if old.status = 'revoked' and new.status is distinct from 'revoked' then
      raise exception 'A revoked release instruction cannot be reactivated';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists legacy_release_rules_protect_writes on public.legacy_release_rules;
create trigger legacy_release_rules_protect_writes
before update on public.legacy_release_rules
for each row execute function public.protect_legacy_rule_writes();

revoke all on function public.protect_legacy_recipient_writes() from public, anon, authenticated;
revoke all on function public.protect_legacy_rule_writes() from public, anon, authenticated;

create or replace function public.legacy_item_is_eligible(
  p_record_id uuid,
  p_owner_user_id uuid,
  p_item_type text,
  p_item_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_item_type = 'life_event' then exists (
      select 1 from public.life_events e
      where e.id = p_item_id and e.record_id = p_record_id and e.visibility = 'private'
    )
    when p_item_type = 'archive_media' then exists (
      select 1 from public.archive_media_attachments a
      where a.id = p_item_id
        and a.owner_user_id = p_owner_user_id
        and a.scan_status = 'content_checked'
        and a.parent_type in ('human_record', 'life_event')
        and (
          (a.parent_type = 'human_record' and a.parent_id = p_record_id)
          or (a.parent_type = 'life_event' and exists (
            select 1 from public.life_events e
            where e.id = a.parent_id and e.record_id = p_record_id and e.visibility = 'private'
          ))
        )
    )
    else false
  end;
$$;
revoke all on function public.legacy_item_is_eligible(uuid, uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.legacy_item_is_eligible(uuid, uuid, text, uuid) to service_role;

create or replace function public.queue_eligible_legacy_releases()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare v_count integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role is required';
  end if;

  insert into public.legacy_release_deliveries as existing(rule_id, recipient_id, record_id)
  select r.id, r.recipient_id, r.record_id
  from public.legacy_release_rules r
  join public.legacy_recipients p on p.id = r.recipient_id
    and p.record_id = r.record_id and p.owner_user_id = r.owner_user_id and p.status = 'active'
  join public.human_records h on h.id = r.record_id and h.owner_user_id = r.owner_user_id
  where r.status = 'active'
    and (
      (r.trigger_type = 'scheduled_date' and r.release_at <= now())
      or (r.trigger_type = 'verified_death' and h.life_status = 'death_verified')
      or (r.trigger_type = 'death_after_date' and h.life_status = 'death_verified' and r.release_at <= now())
    )
    and exists (
      select 1 from public.consent_grants c
      where c.record_id = r.record_id and c.purpose = 'legacy_remember'
        and c.decision = 'granted'
        and c.decided_at = (
          select max(c2.decided_at) from public.consent_grants c2
          where c2.record_id = r.record_id and c2.purpose = 'legacy_remember'
        )
    )
    and (
      h.life_status <> 'death_verified'
      or exists (
        select 1 from public.consent_grants pc
        where pc.record_id = r.record_id and pc.purpose = 'legacy_preserve'
          and pc.decision = 'granted'
          and pc.decided_at = (
            select max(pc2.decided_at) from public.consent_grants pc2
            where pc2.record_id = r.record_id and pc2.purpose = 'legacy_preserve'
          )
      )
    )
    and exists (
      select 1 from public.legacy_release_items i
      where i.rule_id = r.id
        and public.legacy_item_is_eligible(r.record_id, r.owner_user_id, i.item_type, i.item_id)
    )
  on conflict (rule_id, recipient_id) do update
    set status = 'queued', queued_at = now(), last_error = null
    where existing.status = 'cancelled';

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.queue_eligible_legacy_releases() from public, anon, authenticated;
grant execute on function public.queue_eligible_legacy_releases() to service_role;

create or replace function public.resolve_legacy_access(p_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_token public.legacy_access_tokens%rowtype; v_delivery public.legacy_release_deliveries%rowtype;
  v_rule public.legacy_release_rules%rowtype; v_person public.legacy_recipients%rowtype;
  v_record public.human_records%rowtype; v_items jsonb;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role is required';
  end if;
  if p_token_hash !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into v_token from public.legacy_access_tokens
  where token_hash = p_token_hash and redeemed_at is null and revoked_at is null and expires_at > now()
  for update;
  if not found then return null; end if;
  select * into v_delivery from public.legacy_release_deliveries where id = v_token.delivery_id;
  select * into v_rule from public.legacy_release_rules where id = v_delivery.rule_id and status = 'active';
  select * into v_person from public.legacy_recipients where id = v_delivery.recipient_id and status = 'active';
  select * into v_record from public.human_records where id = v_delivery.record_id;
  if v_delivery.id is null or v_rule.id is null or v_person.id is null or v_record.id is null then return null; end if;
  if v_rule.trigger_type in ('verified_death','death_after_date') and v_record.life_status <> 'death_verified' then return null; end if;
  if v_rule.trigger_type in ('scheduled_date','death_after_date') and v_rule.release_at > now() then return null; end if;
  if not exists (
    select 1 from public.consent_grants c
    where c.record_id = v_record.id and c.purpose = 'legacy_remember' and c.decision = 'granted'
      and c.decided_at = (select max(c2.decided_at) from public.consent_grants c2 where c2.record_id = v_record.id and c2.purpose = 'legacy_remember')
  ) then return null; end if;
  if v_record.life_status = 'death_verified' and not exists (
    select 1 from public.consent_grants c
    where c.record_id = v_record.id and c.purpose = 'legacy_preserve' and c.decision = 'granted'
      and c.decided_at = (select max(c2.decided_at) from public.consent_grants c2 where c2.record_id = v_record.id and c2.purpose = 'legacy_preserve')
  ) then return null; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'item_type', i.item_type, 'item_id', i.item_id,
    'title', case when i.item_type = 'life_event' then e.title else a.original_name end,
    'description', case when i.item_type = 'life_event' then e.description else null end,
    'occurred_on', case when i.item_type = 'life_event' then e.occurred_on else null end,
    'mime_type', case when i.item_type = 'archive_media' then a.mime_type else null end,
    'storage_object_path', case when i.item_type = 'archive_media' then a.storage_object_path else null end
  )), '[]'::jsonb) into v_items
  from public.legacy_release_items i
  left join public.life_events e on i.item_type = 'life_event' and e.id = i.item_id and e.record_id = v_record.id and e.visibility = 'private'
  left join public.archive_media_attachments a on i.item_type = 'archive_media' and a.id = i.item_id
    and a.owner_user_id = v_record.owner_user_id and a.scan_status = 'content_checked'
  where i.rule_id = v_rule.id
    and public.legacy_item_is_eligible(v_record.id, v_record.owner_user_id, i.item_type, i.item_id)
    and ((i.item_type = 'life_event' and e.id is not null) or (i.item_type = 'archive_media' and a.id is not null));
  return jsonb_build_object(
    'recipient_name', v_person.full_name,
    'record_display_name', v_record.display_name,
    'released_at', now(),
    'items', v_items,
    'notice', 'This is a user-authorized legacy release. It is not a legal grant of ownership or estate authority.'
  );
end;
$$;
revoke all on function public.resolve_legacy_access(text) from public, anon, authenticated;
grant execute on function public.resolve_legacy_access(text) to service_role;
