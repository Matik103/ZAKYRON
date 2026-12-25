-- Invite-only staff and admin review boundaries.
-- Fixture accounts only. The transaction is rolled back.
begin;

do $$
declare
  owner_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01';
  admin_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02';
  moderator_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03';
  stranger_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04';
  invited_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05';
  record_id uuid;
  request_id uuid;
  seen integer;
  staff_role text;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    ('00000000-0000-0000-0000-000000000000', owner_id, 'authenticated', 'authenticated', 'admin-owner@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', admin_id, 'authenticated', 'authenticated', 'admin-staff@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', moderator_id, 'authenticated', 'authenticated', 'admin-moderator@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', stranger_id, 'authenticated', 'authenticated', 'admin-stranger@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', invited_id, 'authenticated', 'authenticated', 'admin-invited@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');

  insert into public.staff_accounts(user_id, email, role, status, activated_at)
  values
    (admin_id, 'admin-staff@example.invalid', 'admin', 'active', now()),
    (moderator_id, 'admin-moderator@example.invalid', 'moderator', 'active', now()),
    (invited_id, 'admin-invited@example.invalid', 'admin', 'invited', null);

  insert into public.human_records(owner_user_id, display_name, birth_place_label)
  values (owner_id, 'Fixture owner', 'Fixture place')
  returning id into record_id;

  insert into public.correction_requests(record_id, requested_by, subject_type, subject_id, reason, status)
  values (record_id, owner_id, 'human_record', record_id, 'Please correct the recorded birth place after lock.', 'submitted')
  returning id into request_id;

  insert into public.archive_rights_requests(user_id, request_type, status, note)
  values (owner_id, 'deletion', 'submitted', 'Please review deletion of this private archive.');

  insert into public.contact_inquiries(full_name, email, inquiry_type, message)
  values ('Fixture Correspondent', 'correspondent@example.invalid', 'research', 'This is a fixture inquiry long enough to store.');

  -- Ordinary users cannot read staff rows that are not their own, or private queues.
  perform set_config('request.jwt.claim.sub', stranger_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', stranger_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  perform set_config('role', 'authenticated', true);
  set local role authenticated;

  select count(*) into seen from public.staff_accounts;
  if seen <> 0 then raise exception 'FAIL ordinary user read staff accounts'; end if;

  select count(*) into seen from public.correction_requests;
  if seen <> 0 then raise exception 'FAIL ordinary user read another correction request'; end if;

  select count(*) into seen from public.archive_rights_requests;
  if seen <> 0 then raise exception 'FAIL ordinary user read another rights request'; end if;

  begin
    select count(*) into seen from public.contact_inquiries;
    if seen <> 0 then raise exception 'FAIL ordinary user read contact inquiries'; end if;
  exception
    when insufficient_privilege then null;
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  begin
    perform public.review_correction_request(request_id, 'accepted', 'This ordinary account must not review corrections.');
    raise exception 'FAIL ordinary user reviewed a correction';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  begin
    insert into public.staff_accounts(user_id, email, role, status)
    values (stranger_id, 'admin-stranger@example.invalid', 'admin', 'active');
    raise exception 'FAIL ordinary user created a staff account';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  -- Invited staff cannot review until they activate.
  reset role;
  perform set_config('request.jwt.claim.sub', invited_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', invited_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  set local role authenticated;

  if public.is_staff_admin() then raise exception 'FAIL invited staff counted as an active administrator'; end if;
  select count(*) into seen from public.correction_requests;
  if seen <> 0 then raise exception 'FAIL invited staff read the correction queue'; end if;

  -- Active moderator can moderate perspectives without a JWT claim, and cannot open admin-only queues.
  reset role;
  perform set_config('request.jwt.claim.sub', moderator_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', moderator_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  set local role authenticated;

  if not public.is_zakyron_moderator() then raise exception 'FAIL active staff moderator was not recognised'; end if;
  if public.is_staff_admin() then raise exception 'FAIL moderator received administrator permission'; end if;
  select count(*) into seen from public.correction_requests;
  if seen <> 0 then raise exception 'FAIL moderator read correction requests'; end if;

  -- Active administrator can review submitted queues and cannot browse unrelated private records.
  reset role;
  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', admin_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  set local role authenticated;

  if not public.is_staff_admin() then raise exception 'FAIL active administrator was not recognised'; end if;
  select count(*) into seen from public.staff_accounts;
  if seen < 3 then raise exception 'FAIL administrator could not read staff accounts'; end if;
  select count(*) into seen from public.correction_requests where id = request_id;
  if seen <> 1 then raise exception 'FAIL administrator could not read the correction queue'; end if;
  select count(*) into seen from public.archive_rights_requests;
  if seen <> 1 then raise exception 'FAIL administrator could not read rights requests'; end if;
  select count(*) into seen from public.contact_inquiries;
  if seen <> 1 then raise exception 'FAIL administrator could not read contact inquiries'; end if;
  select count(*) into seen from public.human_records where id = record_id;
  if seen <> 0 then raise exception 'FAIL administrator browsed a private human record'; end if;

  perform public.review_correction_request(request_id, 'under_review', 'The submitted correction is now under review.');
  select status into staff_role from public.correction_requests where id = request_id;
  if staff_role <> 'under_review' then raise exception 'FAIL correction review did not record under_review'; end if;

  -- Owner still sees only their own request.
  reset role;
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  set local role authenticated;
  select count(*) into seen from public.correction_requests where requested_by = owner_id;
  if seen <> 1 then raise exception 'FAIL owner lost access to their correction request'; end if;

  reset role;
end;
$$;

rollback;
