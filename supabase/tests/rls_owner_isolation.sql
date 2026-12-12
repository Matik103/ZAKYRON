-- Throws if owner isolation or prohibited self-verification fails.
-- The transaction is rolled back. No fixture accounts remain.
begin;

do $$
declare
  user_a uuid := '11111111-1111-4111-8111-111111111111';
  user_b uuid := '22222222-2222-4222-8222-222222222222';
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
      if sqlerrm not ilike '%authorised%' and sqlerrm not ilike '%verification%' then
        raise;
      end if;
  end;

  begin
    update public.human_records set record_code = gen_random_uuid() where id = record_a;
    raise exception 'FAIL record code change was allowed';
  exception
    when others then
      if sqlerrm not ilike '%identity%' then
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
