-- ZAKYRON Legacy & Continuity: owner-controlled recipients and release instructions.
-- Automated release is conditional on current consent and independently verified death,
-- or a future date expressly chosen by the record owner. No incapacity inference is made.

create table public.legacy_recipients (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.human_records(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null check (char_length(trim(email)) between 5 and 254),
  relationship_label text,
  status text not null default 'active' check (status in ('active','revoked')),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  constraint legacy_recipient_email_normalized check (email = lower(trim(email)))
);
create unique index legacy_recipients_record_email_idx on public.legacy_recipients(record_id, email);
create index legacy_recipients_owner_idx on public.legacy_recipients(owner_user_id, created_at desc);

create table public.legacy_release_rules (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.human_records(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references public.legacy_recipients(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 3 and 120),
  trigger_type text not null check (trigger_type in ('scheduled_date','verified_death','death_after_date')),
  release_at timestamptz,
  status text not null default 'active' check (status in ('active','paused','revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revoked_at timestamptz,
  constraint legacy_release_date_shape check (
    (trigger_type in ('scheduled_date','death_after_date') and release_at is not null)
    or (trigger_type = 'verified_death' and release_at is null)
  )
);
create index legacy_release_rules_due_idx on public.legacy_release_rules(status, trigger_type, release_at);
create index legacy_release_rules_owner_idx on public.legacy_release_rules(owner_user_id, created_at desc);

create table public.legacy_release_items (
  id uuid primary key default gen_random_uuid(),
  rule_id uuid not null references public.legacy_release_rules(id) on delete cascade,
  record_id uuid not null references public.human_records(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('archive_media','life_event')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  unique(rule_id, item_type, item_id)
);
create index legacy_release_items_rule_idx on public.legacy_release_items(rule_id);

create table public.legacy_release_deliveries (
  id uuid primary key default gen_random_uuid(),
  rule_id uuid not null references public.legacy_release_rules(id) on delete restrict,
  recipient_id uuid not null references public.legacy_recipients(id) on delete restrict,
  record_id uuid not null references public.human_records(id) on delete restrict,
  status text not null default 'queued'
    check (status in ('queued','sent','accessed','cancelled','failed')),
  queued_at timestamptz not null default now(),
  sent_at timestamptz,
  accessed_at timestamptz,
  last_error text,
  unique(rule_id, recipient_id)
);
create index legacy_release_deliveries_owner_idx on public.legacy_release_deliveries(record_id, queued_at desc);

create table public.legacy_access_tokens (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null unique references public.legacy_release_deliveries(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  redeemed_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.legacy_recipients enable row level security;
alter table public.legacy_release_rules enable row level security;
alter table public.legacy_release_items enable row level security;
alter table public.legacy_release_deliveries enable row level security;
alter table public.legacy_access_tokens enable row level security;

revoke all on public.legacy_recipients, public.legacy_release_rules, public.legacy_release_items,
  public.legacy_release_deliveries, public.legacy_access_tokens from public, anon, authenticated;
grant select, insert, update on public.legacy_recipients to authenticated;
grant select, insert, update, delete on public.legacy_release_rules to authenticated;
grant select, insert, delete on public.legacy_release_items to authenticated;
grant select on public.legacy_release_deliveries to authenticated;

create policy "owners manage their legacy recipients" on public.legacy_recipients
for all to authenticated
using (owner_user_id = (select auth.uid()) and exists (
  select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())
))
with check (owner_user_id = (select auth.uid()) and exists (
  select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())
));

create policy "owners manage their legacy rules" on public.legacy_release_rules
for all to authenticated
using (owner_user_id = (select auth.uid()) and exists (
  select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid())
))
with check (
  owner_user_id = (select auth.uid())
  and exists (select 1 from public.human_records r where r.id = record_id and r.owner_user_id = (select auth.uid()))
  and (status = 'revoked' or exists (select 1 from public.legacy_recipients p where p.id = recipient_id and p.record_id = record_id and p.owner_user_id = (select auth.uid()) and p.status = 'active'))
);

create policy "owners manage selected legacy items" on public.legacy_release_items
for all to authenticated
using (owner_user_id = (select auth.uid()) and exists (
  select 1 from public.legacy_release_rules r where r.id = rule_id and r.owner_user_id = (select auth.uid())
))
with check (
  owner_user_id = (select auth.uid())
  and exists (select 1 from public.legacy_release_rules r where r.id = rule_id and r.record_id = record_id and r.owner_user_id = (select auth.uid()) and r.status <> 'revoked')
  and (
    (item_type = 'archive_media' and exists (
      select 1 from public.archive_media_attachments a
      where a.id = item_id and a.owner_user_id = (select auth.uid())
        and a.parent_type in ('human_record','life_event')
        and a.scan_status = 'content_checked'
        and (
          (a.parent_type = 'human_record' and a.parent_id = record_id)
          or (a.parent_type = 'life_event' and exists (
            select 1 from public.life_events e where e.id = a.parent_id and e.record_id = record_id and e.visibility = 'private'
          ))
        )
    ))
    or (item_type = 'life_event' and exists (
      select 1 from public.life_events e where e.id = item_id and e.record_id = record_id and e.visibility = 'private'
    ))
  )
);

create policy "owners read their legacy delivery status" on public.legacy_release_deliveries
for select to authenticated
using (exists (
  select 1 from public.human_records r
  where r.id = record_id and r.owner_user_id = (select auth.uid())
));

-- Only a trusted server worker can enqueue releases or mint/redeem access tokens.
revoke all on public.legacy_access_tokens from service_role;
grant select, insert, update, delete on public.legacy_access_tokens to service_role;
grant select, insert, update on public.legacy_release_deliveries to service_role;
grant select on public.legacy_recipients, public.legacy_release_rules, public.legacy_release_items, public.human_records, public.consent_grants, public.archive_media_attachments, public.life_events to service_role;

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
      where i.rule_id = r.id and (
        (i.item_type = 'life_event' and exists (
          select 1 from public.life_events e where e.id = i.item_id and e.record_id = r.record_id and e.visibility = 'private'
        ))
        or (i.item_type = 'archive_media' and exists (
          select 1 from public.archive_media_attachments a
          where a.id = i.item_id and a.owner_user_id = r.owner_user_id
            and a.scan_status = 'content_checked'
            and a.parent_type in ('human_record','life_event')
        ))
      )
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

create or replace function public.mint_legacy_access_token(p_delivery_id uuid, p_token_hash text, p_expires_at timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_delivery public.legacy_release_deliveries%rowtype;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'Service role is required'; end if;
  if p_token_hash !~ '^[0-9a-f]{64}$' or p_expires_at <= now() or p_expires_at > now() + interval '30 days' then
    raise exception 'Invalid access token parameters';
  end if;
  select * into v_delivery from public.legacy_release_deliveries where id = p_delivery_id for update;
  if not found or v_delivery.status not in ('queued','failed') then raise exception 'Delivery is not eligible'; end if;
  insert into public.legacy_access_tokens(delivery_id, token_hash, expires_at)
  values (p_delivery_id, p_token_hash, p_expires_at)
  on conflict (delivery_id) do update
    set token_hash = excluded.token_hash, expires_at = excluded.expires_at, redeemed_at = null, revoked_at = null;
end;
$$;
revoke all on function public.mint_legacy_access_token(uuid,text,timestamptz) from public, anon, authenticated;
grant execute on function public.mint_legacy_access_token(uuid,text,timestamptz) to service_role;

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
  left join public.life_events e on i.item_type = 'life_event' and e.id = i.item_id and e.record_id = v_record.id
  left join public.archive_media_attachments a on i.item_type = 'archive_media' and a.id = i.item_id
    and a.owner_user_id = v_record.owner_user_id and a.scan_status = 'content_checked'
  where i.rule_id = v_rule.id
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

comment on table public.legacy_recipients is 'Owner-designated trusted recipients. Contact details are private and do not confer access by themselves.';
comment on table public.legacy_release_rules is 'Owner-authored release conditions. Automated release requires current legacy_remember consent and verified trigger conditions.';
comment on table public.legacy_release_items is 'Granular allow-list of original private items eligible for one release instruction.';
comment on table public.legacy_release_deliveries is 'Private delivery lifecycle and audit status. No recipient access is granted by a queued or sent email alone.';
comment on table public.legacy_access_tokens is 'Hashed, expiring, one-use recipient access tokens; plaintext tokens are never stored.';


-- Redemption is committed only after every selected private file has a valid
-- short-lived signed URL. Concurrent attempts race safely on the token row.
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
  if not exists (
    select 1 from public.consent_grants c
    where c.record_id = v_record.id and c.purpose = 'legacy_remember' and c.decision = 'granted'
      and c.decided_at = (select max(c2.decided_at) from public.consent_grants c2 where c2.record_id = v_record.id and c2.purpose = 'legacy_remember')
  ) then return false; end if;
  if v_record.life_status = 'death_verified' and not exists (
    select 1 from public.consent_grants c
    where c.record_id = v_record.id and c.purpose = 'legacy_preserve' and c.decision = 'granted'
      and c.decided_at = (select max(c2.decided_at) from public.consent_grants c2 where c2.record_id = v_record.id and c2.purpose = 'legacy_preserve')
  ) then return false; end if;
  update public.legacy_access_tokens set redeemed_at = now() where id = v_token.id and redeemed_at is null;
  if not found then return false; end if;
  update public.legacy_release_deliveries set status = 'accessed', accessed_at = now() where id = v_delivery.id;
  return true;
end;
$$;
revoke all on function public.consume_legacy_access(text) from public, anon, authenticated;
grant execute on function public.consume_legacy_access(text) to service_role;
