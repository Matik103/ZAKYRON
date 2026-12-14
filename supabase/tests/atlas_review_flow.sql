-- Reviewer verification and death-report review. Rolled back. No fixture accounts remain.
begin;

do $$
declare
  user_a uuid := '11111111-1111-4111-8111-111111111111';
  user_b uuid := '22222222-2222-4222-8222-222222222222';
  record_b uuid;
  code_b uuid;
  event_b uuid;
  report_id uuid;
  seen integer;
  message text;
  status_now public.life_status;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    ('00000000-0000-0000-0000-000000000000', user_a, 'authenticated', 'authenticated', 'atlas-a@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', user_b, 'authenticated', 'authenticated', 'atlas-b@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');

  perform set_config('request.jwt.claim.sub', user_b::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_b, 'role', 'authenticated', 'app_metadata', json_build_object('atlas_reviewer', false))::text, true);
  execute 'set local role authenticated';

  insert into public.human_records (owner_user_id, display_name, birth_date_precision)
  values (user_b, 'Subject fixture', 'unknown')
  returning id, record_code into record_b, code_b;

  insert into public.life_events (record_id, event_type, title, occurred_on, date_precision, created_by, visibility, evidence_class)
  values (record_b, 'birth', 'Birth recorded', date '1980-06-01', 'day', user_b, 'private', 'self_confirmed')
  returning id into event_b;

  insert into public.evidence_items (record_id, life_event_id, source_type, source_description, submitted_by)
  values (record_b, event_b, 'family_witness', 'A private source description of sufficient length.', user_b);

  perform set_config('request.jwt.claim.sub', user_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated', 'app_metadata', json_build_object('atlas_reviewer', false))::text, true);

  select count(*) into seen from public.life_events where id = event_b;
  if seen <> 0 then
    raise exception 'FAIL another account read a private life event';
  end if;

  message := public.submit_death_report(
    code_b, 'Sibling', date '2020-01-01', 'day', 'A city', 'city',
    null, null, null, 'family_witness', 'A private source description of sufficient length.', null
  );
  if message not like 'If a matching eligible record exists%' then
    raise exception 'FAIL death report response was not opaque: %', message;
  end if;
  select life_status into status_now from public.human_records where id = record_b;
  if status_now <> 'living' then
    raise exception 'FAIL a submission changed life status to %', status_now;
  end if;
  select id into report_id from public.death_reports where reported_by = user_a and target_record_id = record_b;
  if report_id is null then
    raise exception 'FAIL an eligible report was not stored';
  end if;

  begin
    perform public.review_death_report(report_id, 'verified', 'This note is long enough to be a review.');
    raise exception 'FAIL a non-reviewer verified a death report';
  exception
    when others then
      if sqlerrm ilike '%FAIL a non-reviewer%' or sqlerrm not ilike '%reviewer%' then
        raise;
      end if;
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated', 'app_metadata', json_build_object('atlas_reviewer', true))::text, true);
  message := public.review_life_event(event_b, 'verified', 'This note is long enough to be a review.');
  if message not like '%recorded%' then
    raise exception 'FAIL reviewer decision was not recorded: %', message;
  end if;

  message := public.review_death_report(report_id, 'verified', 'This note is long enough to be a review.');
  if message not like '%recorded%' then
    raise exception 'FAIL death review was not recorded: %', message;
  end if;
  select life_status into status_now from public.human_records where id = record_b;
  if status_now <> 'death_verified' then
    raise exception 'FAIL reviewed death left life status as %', status_now;
  end if;

  select count(*) into seen
  from public.public_atlas_aggregates
  where event_count < 10;
  if seen <> 0 then
    raise exception 'FAIL public aggregate cell below the minimum of 10';
  end if;
end;
$$;

rollback;
