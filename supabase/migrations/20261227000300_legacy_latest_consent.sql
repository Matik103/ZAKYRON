-- Latest Legacy consent must be deterministic even when two decisions share a
-- timestamp. Queueing, recipient resolution, and token consumption all use the
-- same latest-row rule: decided_at desc, then id desc.

create or replace function public.legacy_latest_consent_granted(
  p_record_id uuid,
  p_purpose public.consent_purpose
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select c.decision = 'granted'
    from public.consent_grants c
    where c.record_id = p_record_id
      and c.purpose = p_purpose
    order by c.decided_at desc, c.id desc
    limit 1
  ), false);
$$;
revoke all on function public.legacy_latest_consent_granted(uuid, public.consent_purpose) from public, anon, authenticated;
grant execute on function public.legacy_latest_consent_granted(uuid, public.consent_purpose) to service_role;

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
    and public.legacy_latest_consent_granted(r.record_id, 'legacy_remember')
    and (
      h.life_status <> 'death_verified'
      or public.legacy_latest_consent_granted(r.record_id, 'legacy_preserve')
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
  if not public.legacy_latest_consent_granted(v_record.id, 'legacy_remember') then return null; end if;
  if v_record.life_status = 'death_verified' and not public.legacy_latest_consent_granted(v_record.id, 'legacy_preserve') then return null; end if;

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

create or replace function public.consume_legacy_access(p_token_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token public.legacy_access_tokens%rowtype;
  v_delivery public.legacy_release_deliveries%rowtype;
  v_rule public.legacy_release_rules%rowtype;
  v_person public.legacy_recipients%rowtype;
  v_record public.human_records%rowtype;
begin
  if coalesce(auth.role(), '') <> 'service_role' or p_token_hash !~ '^[0-9a-f]{64}$' then return false; end if;
  select * into v_token from public.legacy_access_tokens
  where token_hash = p_token_hash and redeemed_at is null and revoked_at is null and expires_at > now()
  for update;
  if not found then return false; end if;
  select * into v_delivery from public.legacy_release_deliveries where id = v_token.delivery_id;
  select * into v_rule from public.legacy_release_rules where id = v_delivery.rule_id and status = 'active';
  select * into v_person from public.legacy_recipients where id = v_delivery.recipient_id and status = 'active';
  select * into v_record from public.human_records where id = v_delivery.record_id;
  if v_delivery.id is null or v_rule.id is null or v_person.id is null or v_record.id is null then return false; end if;
  if v_rule.trigger_type in ('verified_death','death_after_date') and v_record.life_status <> 'death_verified' then return false; end if;
  if v_rule.trigger_type in ('scheduled_date','death_after_date') and v_rule.release_at > now() then return false; end if;
  if not public.legacy_latest_consent_granted(v_record.id, 'legacy_remember') then return false; end if;
  if v_record.life_status = 'death_verified' and not public.legacy_latest_consent_granted(v_record.id, 'legacy_preserve') then return false; end if;
  update public.legacy_access_tokens set redeemed_at = now() where id = v_token.id and redeemed_at is null;
  if not found then return false; end if;
  update public.legacy_release_deliveries set status = 'accessed', accessed_at = now() where id = v_delivery.id;
  return true;
end;
$$;
revoke all on function public.consume_legacy_access(text) from public, anon, authenticated;
grant execute on function public.consume_legacy_access(text) to service_role;
