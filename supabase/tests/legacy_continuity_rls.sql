-- Legacy & Continuity isolation, consent, pause/revoke, token, and death gates.
-- The transaction is rolled back. Fixture accounts do not remain.
begin;

do $$
declare
  owner_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  stranger_id uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
  v_record_id uuid;
  v_stranger_record uuid;
  v_event_id uuid;
  v_foreign_event uuid;
  v_recipient_id uuid;
  v_rule_id uuid;
  v_delivery_id uuid;
  v_token_hash text := repeat('ab', 32);
  seen integer;
  payload jsonb;
  consumed boolean;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    ('00000000-0000-0000-0000-000000000000', owner_id, 'authenticated', 'authenticated', 'legacy-owner@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', stranger_id, 'authenticated', 'authenticated', 'legacy-stranger@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into public.human_records (owner_user_id, display_name, birth_date_precision)
  values (owner_id, 'Legacy owner', 'unknown')
  returning id into v_record_id;

  insert into public.life_events (record_id, event_type, title, description, date_precision, visibility, created_by)
  values (v_record_id, 'other', 'Private letter', 'A private note.', 'unknown', 'private', owner_id)
  returning id into v_event_id;

  insert into public.consent_grants (record_id, purpose, decision, policy_version, explanation_version, granted_by)
  values
    (v_record_id, 'legacy_remember', 'granted', 'test', 'test', owner_id),
    (v_record_id, 'legacy_preserve', 'granted', 'test', 'test', owner_id);

  insert into public.legacy_recipients (record_id, owner_user_id, full_name, email, relationship_label)
  values (v_record_id, owner_id, 'Trusted Person', 'trusted@example.invalid', 'sibling')
  returning id into v_recipient_id;

  insert into public.legacy_release_rules (record_id, owner_user_id, recipient_id, title, trigger_type, release_at)
  values (v_record_id, owner_id, v_recipient_id, 'Letters after a date', 'scheduled_date', now() - interval '1 hour')
  returning id into v_rule_id;

  insert into public.legacy_release_items (rule_id, record_id, owner_user_id, item_type, item_id)
  values (v_rule_id, v_record_id, owner_id, 'life_event', v_event_id);

  begin
    perform public.queue_eligible_legacy_releases();
    raise exception 'FAIL authenticated user executed the release queue';
  exception
    when insufficient_privilege then null;
    when others then
      if sqlerrm not ilike '%permission denied%' and sqlerrm not ilike '%service role%' then
        raise;
      end if;
  end;

  execute 'reset role';
  perform set_config('request.jwt.claim.sub', stranger_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', stranger_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into public.human_records (owner_user_id, display_name, birth_date_precision)
  values (stranger_id, 'Legacy stranger', 'unknown')
  returning id into v_stranger_record;

  insert into public.life_events (record_id, event_type, title, date_precision, visibility, created_by)
  values (v_stranger_record, 'other', 'Stranger event', 'unknown', 'private', stranger_id)
  returning id into v_foreign_event;

  select count(*) into seen from public.legacy_recipients where id = v_recipient_id;
  if seen <> 0 then raise exception 'FAIL stranger read another owner recipient'; end if;
  select count(*) into seen from public.legacy_release_rules where id = v_rule_id;
  if seen <> 0 then raise exception 'FAIL stranger read another owner instruction'; end if;
  select count(*) into seen from public.legacy_release_items where rule_id = v_rule_id;
  if seen <> 0 then raise exception 'FAIL stranger read another owner allow-list'; end if;

  begin
    insert into public.legacy_release_items (rule_id, record_id, owner_user_id, item_type, item_id)
    values (v_rule_id, v_record_id, stranger_id, 'life_event', v_foreign_event);
    raise exception 'FAIL stranger attached an item to another owner instruction';
  exception
    when insufficient_privilege then null;
    when others then
      if sqlerrm not ilike '%row-level security%' and sqlerrm not ilike '%permission denied%' then
        raise;
      end if;
  end;

  execute 'reset role';
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  begin
    insert into public.legacy_release_items (rule_id, record_id, owner_user_id, item_type, item_id)
    values (v_rule_id, v_record_id, owner_id, 'life_event', v_foreign_event);
    raise exception 'FAIL owner attached another person''s life event';
  exception
    when insufficient_privilege then null;
    when check_violation then null;
    when others then
      if sqlerrm not ilike '%row-level security%' and sqlerrm not ilike '%permission denied%' then
        raise;
      end if;
  end;

  update public.legacy_release_rules set status = 'paused' where id = v_rule_id;

  execute 'reset role';
  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';

  perform public.queue_eligible_legacy_releases();
  select count(*) into seen from public.legacy_release_deliveries where rule_id = v_rule_id;
  if seen <> 0 then raise exception 'FAIL paused instruction was queued'; end if;

  execute 'reset role';
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update public.legacy_release_rules set status = 'active' where id = v_rule_id;

  execute 'reset role';
  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  perform public.queue_eligible_legacy_releases();
  select id into v_delivery_id from public.legacy_release_deliveries where rule_id = v_rule_id and status = 'queued';
  if v_delivery_id is null then raise exception 'FAIL due scheduled instruction was not queued'; end if;

  perform public.mint_legacy_access_token(v_delivery_id, v_token_hash, now() + interval '14 days');

  execute 'reset role';
  insert into public.consent_grants (record_id, purpose, decision, policy_version, explanation_version, granted_by, withdrawn_at)
  values (v_record_id, 'legacy_remember', 'withdrawn', 'test', 'test', owner_id, now());

  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  payload := public.resolve_legacy_access(v_token_hash);
  if payload is not null then raise exception 'FAIL withdrawn remembrance consent still resolved access'; end if;
  consumed := public.consume_legacy_access(v_token_hash);
  if consumed then raise exception 'FAIL withdrawn remembrance consent still consumed the token'; end if;

  execute 'reset role';
  insert into public.consent_grants (record_id, purpose, decision, policy_version, explanation_version, granted_by)
  values (v_record_id, 'legacy_remember', 'granted', 'test', 'test', owner_id);

  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  payload := public.resolve_legacy_access(v_token_hash);
  if payload is null or jsonb_array_length(payload->'items') <> 1 then
    raise exception 'FAIL restored consent did not resolve the selected item';
  end if;
  consumed := public.consume_legacy_access(v_token_hash);
  if not consumed then raise exception 'FAIL first token consumption failed'; end if;
  consumed := public.consume_legacy_access(v_token_hash);
  if consumed then raise exception 'FAIL reused token was accepted'; end if;
  payload := public.resolve_legacy_access(v_token_hash);
  if payload is not null then raise exception 'FAIL redeemed token still resolved'; end if;

  execute 'reset role';
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into public.legacy_release_rules (record_id, owner_user_id, recipient_id, title, trigger_type)
  values (v_record_id, owner_id, v_recipient_id, 'After verified death', 'verified_death')
  returning id into v_rule_id;
  insert into public.legacy_release_items (rule_id, record_id, owner_user_id, item_type, item_id)
  values (v_rule_id, v_record_id, owner_id, 'life_event', v_event_id);

  execute 'reset role';
  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  perform public.queue_eligible_legacy_releases();
  select count(*) into seen from public.legacy_release_deliveries where rule_id = v_rule_id;
  if seen <> 0 then raise exception 'FAIL death instruction queued before verified death'; end if;

  execute 'reset role';
  update public.human_records set life_status = 'death_verified' where id = v_record_id;
  insert into public.consent_grants (record_id, purpose, decision, policy_version, explanation_version, granted_by, withdrawn_at)
  values (v_record_id, 'legacy_preserve', 'withdrawn', 'test', 'test', owner_id, now());

  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  perform public.queue_eligible_legacy_releases();
  select count(*) into seen from public.legacy_release_deliveries where rule_id = v_rule_id;
  if seen <> 0 then raise exception 'FAIL death release queued without preservation consent'; end if;

  execute 'reset role';
  insert into public.consent_grants (record_id, purpose, decision, policy_version, explanation_version, granted_by)
  values (v_record_id, 'legacy_preserve', 'granted', 'test', 'test', owner_id);

  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  perform public.queue_eligible_legacy_releases();
  select id into v_delivery_id from public.legacy_release_deliveries where rule_id = v_rule_id;
  if v_delivery_id is null then raise exception 'FAIL verified death with both consents was not queued'; end if;

  begin
    perform public.mint_legacy_access_token(v_delivery_id, repeat('cd', 32), now() - interval '1 minute');
    raise exception 'FAIL expired token mint was accepted';
  exception
    when others then
      if sqlerrm like 'FAIL expired token mint was accepted' then raise; end if;
      if sqlerrm not ilike '%Invalid access token parameters%' then raise; end if;
  end;

  v_token_hash := repeat('ef', 32);
  perform public.mint_legacy_access_token(v_delivery_id, v_token_hash, now() + interval '14 days');
  execute 'reset role';
  update public.legacy_access_tokens set expires_at = now() - interval '1 minute' where token_hash = v_token_hash;
  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  payload := public.resolve_legacy_access(v_token_hash);
  if payload is not null then raise exception 'FAIL expired token still resolved access'; end if;
  consumed := public.consume_legacy_access(v_token_hash);
  if consumed then raise exception 'FAIL expired token was consumed'; end if;

  v_token_hash := repeat('12', 32);
  perform public.mint_legacy_access_token(v_delivery_id, v_token_hash, now() + interval '14 days');
  payload := public.resolve_legacy_access(v_token_hash);
  if payload is null then raise exception 'FAIL active death token did not resolve'; end if;

  execute 'reset role';
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update public.legacy_release_rules set status = 'paused' where id = v_rule_id;

  execute 'reset role';
  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  payload := public.resolve_legacy_access(v_token_hash);
  if payload is not null then raise exception 'FAIL paused instruction still resolved access'; end if;
  consumed := public.consume_legacy_access(v_token_hash);
  if consumed then raise exception 'FAIL paused instruction still consumed the token'; end if;

  execute 'reset role';
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update public.legacy_release_rules set status = 'active' where id = v_rule_id;
  update public.legacy_release_rules set status = 'revoked', revoked_at = now() where id = v_rule_id;

  execute 'reset role';
  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  payload := public.resolve_legacy_access(v_token_hash);
  if payload is not null then raise exception 'FAIL revoked instruction still resolved access'; end if;
  consumed := public.consume_legacy_access(v_token_hash);
  if consumed then raise exception 'FAIL revoked instruction still consumed the token'; end if;

  execute 'reset role';
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.legacy_release_rules (record_id, owner_user_id, recipient_id, title, trigger_type)
  values (v_record_id, owner_id, v_recipient_id, 'Recipient revoke after death', 'verified_death')
  returning id into v_rule_id;
  insert into public.legacy_release_items (rule_id, record_id, owner_user_id, item_type, item_id)
  values (v_rule_id, v_record_id, owner_id, 'life_event', v_event_id);

  execute 'reset role';
  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  perform public.queue_eligible_legacy_releases();
  select id into v_delivery_id from public.legacy_release_deliveries where rule_id = v_rule_id;
  if v_delivery_id is null then raise exception 'FAIL replacement death instruction was not queued'; end if;
  v_token_hash := repeat('34', 32);
  perform public.mint_legacy_access_token(v_delivery_id, v_token_hash, now() + interval '14 days');
  payload := public.resolve_legacy_access(v_token_hash);
  if payload is null then raise exception 'FAIL replacement death token did not resolve'; end if;

  execute 'reset role';
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update public.legacy_recipients set status = 'revoked', revoked_at = now() where id = v_recipient_id;

  execute 'reset role';
  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  payload := public.resolve_legacy_access(v_token_hash);
  if payload is not null then raise exception 'FAIL revoked recipient still resolved access'; end if;
  consumed := public.consume_legacy_access(v_token_hash);
  if consumed then raise exception 'FAIL revoked recipient still consumed the token'; end if;
end;
$$;

do $$
declare
  owner_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  v_record_id uuid;
  v_recipient_id uuid;
  v_rule_id uuid;
begin
  select id into v_record_id from public.human_records where owner_user_id = owner_id;
  select id into v_recipient_id from public.legacy_recipients where record_id = v_record_id;
  select id into v_rule_id from public.legacy_release_rules where record_id = v_record_id and trigger_type = 'verified_death';

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  update public.legacy_recipients set status = 'revoked', revoked_at = now() where id = v_recipient_id and status = 'active';
  begin
    update public.legacy_recipients set status = 'active', revoked_at = null where id = v_recipient_id;
    raise exception 'FAIL revoked recipient was reactivated';
  exception
    when others then
      if sqlerrm like 'FAIL revoked recipient was reactivated' then raise; end if;
      if sqlerrm not ilike '%cannot be reactivated%' then raise; end if;
  end;

  update public.legacy_release_rules set status = 'revoked', revoked_at = now() where id = v_rule_id;
  begin
    update public.legacy_release_rules set status = 'active' where id = v_rule_id;
    raise exception 'FAIL revoked instruction was reactivated';
  exception
    when others then
      if sqlerrm like 'FAIL revoked instruction was reactivated' then raise; end if;
      if sqlerrm not ilike '%cannot be reactivated%' then raise; end if;
  end;
end;
$$;

rollback;
