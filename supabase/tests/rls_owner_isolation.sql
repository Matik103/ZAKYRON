-- Throws if owner isolation or prohibited self-verification fails.
-- The transaction is rolled back. No fixture accounts remain.
begin;

do $$
declare
  user_a uuid := '11111111-1111-4111-8111-111111111111';
  user_b uuid := '22222222-2222-4222-8222-222222222222';
  user_c uuid := '33333333-3333-4333-8333-333333333333';
  record_a uuid;
  seen integer;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    ('00000000-0000-0000-0000-000000000000', user_a, 'authenticated', 'authenticated', 'rls-a@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', user_b, 'authenticated', 'authenticated', 'rls-b@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', user_c, 'authenticated', 'authenticated', 'rls-c@example.invalid',
    extensions.crypt('test-only', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"RLS fixture","terms_accepted":"true","privacy_accepted":"true","research_participation":"true"}'::jsonb,
    now(), now(), '', '', '', ''
  );
  select count(*) into seen from public.user_consents where user_id = user_c and consent_type in ('terms_of_use', 'privacy_policy') and status = 'granted';
  if seen <> 2 then
    raise exception 'FAIL registration recorded % legal rows', seen;
  end if;
  select count(*) into seen from public.user_consents where user_id = user_c and consent_type = 'research_participation';
  if seen <> 0 then
    raise exception 'FAIL registration inferred research consent';
  end if;
  select count(*) into seen from public.human_records where owner_user_id = user_c;
  if seen <> 0 then
    raise exception 'FAIL registration created a human record';
  end if;

  perform set_config('request.jwt.claim.sub', user_a::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into public.human_records (owner_user_id, display_name, birth_date_precision)
  values (user_a, 'RLS fixture', 'unknown')
  returning id into record_a;

  begin
    insert into public.human_records (owner_user_id, display_name, life_status, evidence_class)
    values (user_a, 'Rejected fixture', 'death_verified', 'institutionally_verified');
    raise exception 'FAIL verified insert was allowed';
  exception
    when others then
      if sqlerrm not ilike '%authorised%' and sqlerrm not ilike '%verification%' then
        raise;
      end if;
  end;

  begin
    update public.human_records set evidence_class = 'institutionally_verified' where id = record_a;
    raise exception 'FAIL evidence promotion was allowed';
  exception
    when others then
      if sqlerrm not ilike '%authorised%' and sqlerrm not ilike '%verification%' and sqlerrm not ilike '%contacting the archive%' and sqlerrm not ilike '%permission denied%' then
        raise;
      end if;
  end;

  begin
    update public.human_records set display_name = 'Changed after lock' where id = record_a;
    raise exception 'FAIL locked record edit was allowed';
  exception
    when others then
      if sqlerrm not ilike '%contacting the archive%' and sqlerrm not ilike '%permission denied%' then
        raise;
      end if;
  end;

  begin
    update public.human_records set record_code = gen_random_uuid() where id = record_a;
    raise exception 'FAIL record code change was allowed';
  exception
    when others then
      if sqlerrm not ilike '%identity%' and sqlerrm not ilike '%contacting the archive%' and sqlerrm not ilike '%permission denied%' then
        raise;
      end if;
  end;

  insert into public.life_events (record_id, event_type, title, date_precision, created_by, evidence_class, visibility)
  values (record_a, 'other', 'Undated memory', 'unknown', user_a, 'self_confirmed', 'private');

  begin
    insert into public.life_events (record_id, event_type, title, occurred_on, date_precision, created_by, evidence_class, visibility)
    values (record_a, 'other', 'Invented day', '1990-01-01', 'unknown', user_a, 'self_confirmed', 'private');
    raise exception 'FAIL unknown date stored a day';
  exception
    when check_violation then
      null;
  end;

  begin
    insert into public.consent_grants (record_id, purpose, decision, policy_version, explanation_version, granted_by)
    values (record_a, 'legacy_interact', 'granted', '2026-12-12', 'archive-consent-v1', user_a);
    raise exception 'FAIL generated likeness grant was allowed';
  exception
    when check_violation then
      null;
  end;

  begin
    update public.profiles set account_status = 'suspended' where user_id = user_a;
    raise exception 'FAIL account status change was allowed';
  exception
    when others then
      if sqlerrm not ilike '%privileged%' and sqlerrm not ilike '%account status%' then
        raise;
      end if;
  end;

  perform set_config('request.jwt.claim.sub', user_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_b, 'role', 'authenticated')::text, true);
  select count(*) into seen from public.human_records;
  if seen <> 0 then
    raise exception 'FAIL user B read % record(s)', seen;
  end if;
  select count(*) into seen from public.life_events;
  if seen <> 0 then
    raise exception 'FAIL user B read % event(s)', seen;
  end if;
  select count(*) into seen from public.profiles where user_id = user_a;
  if seen <> 0 then
    raise exception 'FAIL user B read another profile';
  end if;
  select count(*) into seen from public.user_consents where user_id = user_c;
  if seen <> 0 then
    raise exception 'FAIL user B read another consent history';
  end if;
  begin
    insert into public.user_consents (user_id, consent_type, status, policy_version, granted_at, source)
    values (user_a, 'research_participation', 'granted', '2026-12-12', now(), 'account');
    raise exception 'FAIL user B wrote another person consent';
  exception
    when insufficient_privilege then
      if sqlerrm not ilike '%row-level security%' and sqlerrm not ilike '%policy%' then
        raise;
      end if;
  end;

  begin
    execute 'set local role anon';
    select count(*) into seen from public.human_records;
    if seen <> 0 then
      raise exception 'FAIL anon read % record(s)', seen;
    end if;
  exception
    when insufficient_privilege then
      null;
  end;
end;
$$;

rollback;
