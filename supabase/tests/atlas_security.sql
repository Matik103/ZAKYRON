-- Atlas, review, and death-report checks. Rolled back. No fixture accounts remain.
begin;

do $$
declare
  user_a uuid := '11111111-1111-4111-8111-111111111111';
  user_b uuid := '22222222-2222-4222-8222-222222222222';
  record_a uuid;
  record_code_a uuid;
  event_a uuid;
  seen integer;
  message text;
  status_before public.life_status;
  status_after public.life_status;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    ('00000000-0000-0000-0000-000000000000', user_a, 'authenticated', 'authenticated', 'atlas-a@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', user_b, 'authenticated', 'authenticated', 'atlas-b@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"],"atlas_reviewer":true}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');

  perform set_config('request.jwt.claim.sub', user_a::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated', 'app_metadata', json_build_object('atlas_reviewer', false))::text, true);
  execute 'set local role authenticated';

  insert into public.human_records (owner_user_id, display_name, birth_date_precision)
  values (user_a, 'Atlas fixture', 'unknown')
  returning id, record_code into record_a, record_code_a;

  insert into public.life_events (record_id, event_type, title, occurred_on, date_precision, created_by, visibility, evidence_class)
  values (record_a, 'birth', 'Birth recorded', date '1990-01-01', 'day', user_a, 'private', 'self_confirmed')
  returning id into event_a;

  begin
    update public.life_events set verification_status = 'verified', reviewed_at = now(), reviewed_by = user_a where id = event_a;
    raise exception 'FAIL owner verified their own event';
  exception
    when others then
      if sqlerrm ilike '%FAIL owner%' or (sqlerrm not ilike '%authorised%' and sqlerrm not ilike '%review%') then
        raise;
      end if;
  end;

  begin
    perform public.review_life_event(event_a, 'verified', 'This note is long enough to be a review.');
    raise exception 'FAIL ordinary user reviewed an event';
  exception
    when others then
      if sqlerrm ilike '%FAIL ordinary%' or sqlerrm not ilike '%reviewer%' then
        raise;
      end if;
  end;

  begin
    perform public.refresh_public_atlas_aggregates();
    raise exception 'FAIL ordinary user refreshed aggregates';
  exception
    when others then
      if sqlerrm ilike '%FAIL ordinary%' or sqlerrm not ilike '%reviewer%' then
        raise;
      end if;
  end;

  begin
    insert into public.death_reports (
      target_record_id, reported_by, relationship_label, date_precision, source_type, source_description
    ) values (
      record_a, user_a, 'Sibling', 'unknown', 'family_witness', 'A private source description of sufficient length.'
    );
    raise exception 'FAIL direct death-report insert was allowed';
  exception
    when others then
      if sqlerrm ilike '%FAIL direct%' or (sqlerrm not ilike '%row-level security%' and sqlerrm not ilike '%permission%' and sqlerrm not ilike '%policy%') then
        raise;
      end if;
  end;

  select life_status into status_before from public.human_records where id = record_a;
  message := public.submit_death_report(
    '99999999-9999-4999-8999-999999999999', 'Sibling', null, 'unknown', null, 'unknown',
    null, null, null, 'family_witness', 'A private source description of sufficient length.', null
  );
  select life_status into status_after from public.human_records where id = record_a;
  if message not like 'If a matching eligible record exists%' then
    raise exception 'FAIL record-code lookup revealed a result: %', message;
  end if;
  if status_before is distinct from status_after then
    raise exception 'FAIL an ineligible report changed life status';
  end if;

  execute 'set local role anon';
  begin
    select count(*) into seen from public.life_events;
    if seen <> 0 then raise exception 'FAIL anon read % life event(s)', seen; end if;
  exception
    when insufficient_privilege then null;
  end;
  begin
    select count(*) into seen from public.death_reports;
    if seen <> 0 then raise exception 'FAIL anon read % death report(s)', seen; end if;
  exception
    when insufficient_privilege then null;
  end;
  begin
    select count(*) into seen from public.evidence_items;
    if seen <> 0 then raise exception 'FAIL anon read % evidence row(s)', seen; end if;
  exception
    when insufficient_privilege then null;
  end;
  select count(*) into seen from public.public_atlas_aggregates;
  if seen < 0 then raise exception 'FAIL public aggregate read'; end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'public_atlas_aggregates'
      and column_name in ('display_name', 'record_id', 'owner_user_id', 'exact_date')
  ) then
    raise exception 'FAIL public aggregates expose an individual field';
  end if;
end;
$$;

rollback;
