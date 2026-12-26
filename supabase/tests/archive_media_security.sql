-- Private media RLS, storage, reviewer, and lifecycle checks.
-- The transaction is rolled back. No fixture accounts remain.
begin;

do $$
declare
  user_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  user_b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  user_r uuid := 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  user_m uuid := 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  record_a uuid;
  record_b uuid;
  code_a uuid;
  event_a uuid;
  evidence_private uuid;
  evidence_birth uuid;
  report_b uuid;
  contribution_private uuid;
  contribution_public uuid;
  correction_a uuid;
  path_a text;
  path_b text;
  path_record text;
  path_correction text;
  path_evidence text;
  path_report text;
  path_public text;
  path_orphan text;
  seen integer;
  bucket_public boolean;
  bucket_limit bigint;
  report_id uuid;
  cleaned integer;
begin
  select public, file_size_limit into bucket_public, bucket_limit
  from storage.buckets where id = 'human-archive-private';
  if bucket_public is distinct from false or bucket_limit is distinct from 52428800 then
    raise exception 'FAIL private bucket is missing or misconfigured';
  end if;
  if not exists (
    select 1 from storage.buckets
    where id = 'human-archive-private'
      and allowed_mime_types @> array['image/jpeg','audio/ogg','application/pdf']
  ) then
    raise exception 'FAIL bucket MIME allowlist is incomplete';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    ('00000000-0000-0000-0000-000000000000', user_a, 'authenticated', 'authenticated', 'media-a@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"atlas_reviewer":true,"zakyron_moderator":true}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', user_b, 'authenticated', 'authenticated', 'media-b@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', user_r, 'authenticated', 'authenticated', 'media-r@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"],"atlas_reviewer":true}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', user_m, 'authenticated', 'authenticated', 'media-m@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"],"zakyron_moderator":true}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');

  perform set_config('request.jwt.claim.sub', user_a::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated', 'app_metadata', json_build_object('atlas_reviewer', false, 'zakyron_moderator', false), 'user_metadata', json_build_object('atlas_reviewer', true, 'zakyron_moderator', true))::text, true);
  execute 'set local role authenticated';

  insert into public.human_records (owner_user_id, display_name, birth_date_precision)
  values (user_a, 'Media fixture A', 'unknown')
  returning id, record_code into record_a, code_a;

  insert into public.life_events (record_id, event_type, title, occurred_on, date_precision, created_by, visibility, evidence_class)
  values (record_a, 'birth', 'Birth recorded', date '1990-01-01', 'day', user_a, 'private', 'self_confirmed')
  returning id into event_a;

  insert into public.evidence_items (record_id, life_event_id, source_type, source_description, submitted_by)
  values (record_a, event_a, 'document', 'A private birth source described in enough detail.', user_a)
  returning id into evidence_birth;

  insert into public.life_events (record_id, event_type, title, date_precision, created_by, visibility, evidence_class)
  values (record_a, 'other', 'Private memory', 'unknown', user_a, 'private', 'self_confirmed')
  returning id into event_a;

  insert into public.evidence_items (record_id, life_event_id, source_type, source_description, submitted_by)
  values (record_a, event_a, 'document', 'A private memory source described in enough detail.', user_a)
  returning id into evidence_private;

  insert into public.correction_requests (record_id, requested_by, subject_type, subject_id, reason, proposed_correction, status)
  values (record_a, user_a, 'human_record', record_a, 'Please correct the displayed place name for this record.', '{}'::jsonb, 'submitted')
  returning id into correction_a;

  insert into public.perspective_contributions (owner_user_id, contribution_type, title, body, topic, visibility, moderation_status, programme_key, subcategory_key)
  values (user_a, 'reflection', 'Private draft title', 'This private draft has more than twenty characters.', 'Culture and identity', 'private', 'draft', 'human_voice', 'lived_experience')
  returning id into contribution_private;

  insert into public.perspective_contributions (owner_user_id, contribution_type, title, body, topic, visibility, moderation_status, public_display_name, publication_notice_version, publication_confirmed_at, programme_key, subcategory_key)
  values (user_a, 'reflection', 'Public review title', 'This public submission has more than twenty characters.', 'Culture and identity', 'public', 'pending_review', 'A ZAKYRON contributor', 'human-perspectives-publication-v1', now(), 'human_voice', 'lived_experience')
  returning id into contribution_public;

  path_record := user_a::text || '/human_record/11111111-1111-4111-8111-111111111111.jpg';
  path_correction := user_a::text || '/correction_request/22222222-2222-4222-8222-222222222222.pdf';
  path_evidence := user_a::text || '/evidence_item/33333333-3333-4333-8333-333333333333.jpg';
  path_public := user_a::text || '/perspective_contribution/44444444-4444-4444-8444-444444444444.jpg';
  path_a := user_a::text || '/life_event/55555555-5555-4555-8555-555555555555.jpg';
  path_orphan := user_a::text || '/human_record/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg';

  insert into storage.objects (bucket_id, name, owner, metadata)
  values
    ('human-archive-private', path_record, user_a, '{"mimetype":"image/jpeg","size":12}'::jsonb),
    ('human-archive-private', path_correction, user_a, '{"mimetype":"application/pdf","size":12}'::jsonb),
    ('human-archive-private', path_evidence, user_a, '{"mimetype":"image/jpeg","size":12}'::jsonb),
    ('human-archive-private', path_public, user_a, '{"mimetype":"image/jpeg","size":12}'::jsonb),
    ('human-archive-private', path_a, user_a, '{"mimetype":"image/jpeg","size":12}'::jsonb),
    ('human-archive-private', path_orphan, user_a, '{"mimetype":"image/jpeg","size":12}'::jsonb);

  insert into public.archive_media_attachments (
    owner_user_id, parent_type, parent_id, storage_object_path, original_name, mime_type, byte_size, checksum_sha256, scan_status
  ) values
    (user_a, 'human_record', record_a, path_record, 'record.jpg', 'image/jpeg', 12, repeat('a', 64), 'content_checked'),
    (user_a, 'correction_request', correction_a, path_correction, 'note.pdf', 'application/pdf', 12, repeat('b', 64), 'content_checked'),
    (user_a, 'evidence_item', evidence_birth, path_evidence, 'birth.jpg', 'image/jpeg', 12, repeat('c', 64), 'content_checked'),
    (user_a, 'perspective_contribution', contribution_public, path_public, 'public.jpg', 'image/jpeg', 12, repeat('d', 64), 'content_checked'),
    (user_a, 'life_event', event_a, path_a, 'event.jpg', 'image/jpeg', 12, repeat('e', 64), 'content_checked');

  insert into storage.objects (bucket_id, name, owner, metadata)
  values (
    'human-archive-private',
    user_a::text || '/human_record/66666666-6666-4666-8666-666666666666.bin',
    user_a,
    '{"mimetype":"application/octet-stream","size":12}'::jsonb
  );
  begin
    insert into public.archive_media_attachments (
      owner_user_id, parent_type, parent_id, storage_object_path, original_name, mime_type, byte_size, checksum_sha256, scan_status
    ) values (
      user_a, 'human_record', record_a, user_a::text || '/human_record/66666666-6666-4666-8666-666666666666.bin',
      'bad.bin', 'application/octet-stream', 12, repeat('f', 64), 'content_checked'
    );
    raise exception 'FAIL invalid MIME was allowed';
  exception
    when check_violation then null;
    when insufficient_privilege then null;
  end;

  begin
    insert into public.archive_media_attachments (
      owner_user_id, parent_type, parent_id, storage_object_path, original_name, mime_type, byte_size, checksum_sha256, scan_status
    ) values (
      user_a, 'human_record', record_a, path_orphan, 'huge.jpg', 'image/jpeg', 52428801, repeat('9', 64), 'content_checked'
    );
    raise exception 'FAIL oversized attachment metadata was allowed';
  exception
    when check_violation then null;
    when insufficient_privilege then null;
  end;

  begin
    insert into public.archive_media_attachments (
      owner_user_id, parent_type, parent_id, storage_object_path, original_name, mime_type, byte_size, checksum_sha256, scan_status
    ) values (
      user_a, 'human_record', '99999999-9999-4999-8999-999999999999', path_orphan, 'forged.jpg', 'image/jpeg', 12, repeat('8', 64), 'content_checked'
    );
    raise exception 'FAIL forged parent id was allowed';
  exception
    when insufficient_privilege then null;
    when others then
      if sqlerrm not ilike '%row-level security%' and sqlerrm not ilike '%policy%' and sqlerrm not ilike '%archive_media%' then
        raise;
      end if;
  end;

  begin
    insert into storage.objects (bucket_id, name, owner, metadata)
    values ('human-archive-private', user_b::text || '/human_record/77777777-7777-4777-8777-777777777777.jpg', user_a, '{"mimetype":"image/jpeg","size":12}'::jsonb);
    raise exception 'FAIL owner A uploaded into owner B folder';
  exception
    when insufficient_privilege then null;
    when others then
      if sqlerrm not ilike '%row-level security%' and sqlerrm not ilike '%policy%' then
        raise;
      end if;
  end;

  begin
    update storage.objects set metadata = '{"mimetype":"image/jpeg","size":99}'::jsonb
    where bucket_id = 'human-archive-private' and name = path_record;
    if found then
      raise exception 'FAIL owner A overwrote an existing object';
    end if;
  exception
    when insufficient_privilege then null;
    when others then
      if sqlerrm not ilike '%row-level security%' and sqlerrm not ilike '%policy%' and sqlerrm not ilike '%FAIL owner A overwrote%' then
        raise;
      end if;
  end;

  begin
    delete from storage.objects where bucket_id = 'human-archive-private' and name = path_record;
    if not exists (select 1 from storage.objects where name = path_record) then
      raise exception 'FAIL owner deleted an attached object';
    end if;
  exception
    when insufficient_privilege then null;
    when others then
      if sqlerrm ilike '%FAIL owner deleted%' then
        raise;
      end if;
      if sqlerrm not ilike '%storage%' and sqlerrm not ilike '%policy%' and sqlerrm not ilike '%row-level security%' then
        raise;
      end if;
  end;

  perform set_config('request.jwt.claim.sub', user_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_b, 'role', 'authenticated', 'app_metadata', json_build_object('atlas_reviewer', false, 'zakyron_moderator', false))::text, true);

  insert into public.human_records (owner_user_id, display_name, birth_date_precision)
  values (user_b, 'Media fixture B', 'unknown')
  returning id into record_b;

  select count(*) into seen from public.archive_media_attachments;
  if seen <> 0 then
    raise exception 'FAIL owner B listed % attachment(s)', seen;
  end if;
  select count(*) into seen from storage.objects where bucket_id = 'human-archive-private' and name = path_record;
  if seen <> 0 then
    raise exception 'FAIL owner B read owner A object';
  end if;

  begin
    insert into public.archive_media_attachments (
      owner_user_id, parent_type, parent_id, storage_object_path, original_name, mime_type, byte_size, checksum_sha256, scan_status
    ) values (
      user_b, 'human_record', record_a, user_b::text || '/human_record/88888888-8888-4888-8888-888888888888.jpg',
      'forged.jpg', 'image/jpeg', 12, repeat('1', 64), 'content_checked'
    );
    raise exception 'FAIL owner B attached media to owner A record';
  exception
    when insufficient_privilege then null;
    when others then
      if sqlerrm not ilike '%row-level security%' and sqlerrm not ilike '%policy%' and sqlerrm not ilike '%archive_media%' then
        raise;
      end if;
  end;

  begin
    delete from storage.objects where bucket_id = 'human-archive-private' and name = path_record;
  exception
    when insufficient_privilege then null;
    when others then
      if sqlerrm not ilike '%storage%' and sqlerrm not ilike '%policy%' and sqlerrm not ilike '%row-level security%' then
        raise;
      end if;
  end;

  report_id := public.submit_death_report_with_media(
    code_a,
    'Family member',
    date '2020-01-01',
    'day',
    null,
    'unknown',
    null,
    null,
    null,
    'family_witness',
    'A family witness described the death in enough detail for review.',
    null
  );
  if report_id is null then
    raise exception 'FAIL eligible death report did not return an id';
  end if;
  report_b := report_id;
  path_report := user_b::text || '/death_report/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.jpg';
  insert into storage.objects (bucket_id, name, owner, metadata)
  values ('human-archive-private', path_report, user_b, '{"mimetype":"image/jpeg","size":12}'::jsonb);
  insert into public.archive_media_attachments (
    owner_user_id, parent_type, parent_id, storage_object_path, original_name, mime_type, byte_size, checksum_sha256, scan_status
  ) values (
    user_b, 'death_report', report_b, path_report, 'report.jpg', 'image/jpeg', 12, repeat('2', 64), 'content_checked'
  );

  -- Death-report RPC: unknown codes return null and do not create a report.
  report_id := public.submit_death_report_with_media(
    '99999999-9999-4999-8999-999999999999',
    'Family member',
    date '2020-01-01',
    'day',
    null,
    'unknown',
    null,
    null,
    null,
    'family_witness',
    'A family witness described the death in enough detail for review.',
    null
  );
  if report_id is not null then
    raise exception 'FAIL unknown record code returned a report id';
  end if;

  -- user_metadata reviewer flags must not grant access to another account's evidence.
  perform set_config('request.jwt.claim.sub', user_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated', 'app_metadata', json_build_object('atlas_reviewer', false, 'zakyron_moderator', false), 'user_metadata', json_build_object('atlas_reviewer', true, 'zakyron_moderator', true))::text, true);
  select count(*) into seen from public.archive_media_attachments where parent_type = 'death_report' and parent_id = report_b;
  if seen <> 0 then
    raise exception 'FAIL user_metadata reviewer claim read death-report media';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', user_r, 'role', 'authenticated', 'app_metadata', json_build_object('atlas_reviewer', true))::text, true);
  perform set_config('request.jwt.claim.sub', user_r::text, true);
  select count(*) into seen from public.archive_media_attachments where parent_type = 'evidence_item' and parent_id = evidence_birth;
  if seen <> 1 then
    raise exception 'FAIL atlas reviewer could not read birth evidence media';
  end if;
  select count(*) into seen from public.archive_media_attachments where parent_type = 'death_report' and parent_id = report_b;
  if seen <> 1 then
    raise exception 'FAIL atlas reviewer could not read death-report media';
  end if;
  select count(*) into seen from public.archive_media_attachments where parent_type in ('human_record','correction_request','life_event');
  if seen <> 0 then
    raise exception 'FAIL atlas reviewer read private record media';
  end if;
  select count(*) into seen from public.archive_media_attachments where parent_type = 'evidence_item' and parent_id = evidence_private;
  if seen <> 0 then
    raise exception 'FAIL atlas reviewer read private event evidence media';
  end if;
  select count(*) into seen from storage.objects where bucket_id = 'human-archive-private' and name = path_record;
  if seen <> 0 then
    raise exception 'FAIL atlas reviewer read private human-record object';
  end if;
  select count(*) into seen from storage.objects where bucket_id = 'human-archive-private' and name = path_report;
  if seen <> 1 then
    raise exception 'FAIL atlas reviewer could not read death-report object';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', user_m, 'role', 'authenticated', 'app_metadata', json_build_object('zakyron_moderator', true))::text, true);
  perform set_config('request.jwt.claim.sub', user_m::text, true);
  select count(*) into seen from public.archive_media_attachments where parent_type = 'perspective_contribution' and parent_id = contribution_public;
  if seen <> 1 then
    raise exception 'FAIL moderator could not read public-review media';
  end if;
  select count(*) into seen from public.archive_media_attachments where parent_id = contribution_private or parent_type in ('human_record','correction_request');
  if seen <> 0 then
    raise exception 'FAIL moderator read private media';
  end if;
  select count(*) into seen from storage.objects where bucket_id = 'human-archive-private' and name = path_correction;
  if seen <> 0 then
    raise exception 'FAIL moderator read correction-request object';
  end if;

  execute 'set local role anon';
  begin
    select count(*) into seen from public.archive_media_attachments;
    if seen <> 0 then
      raise exception 'FAIL anon listed media metadata';
    end if;
  exception
    when insufficient_privilege then null;
  end;
  select count(*) into seen from public.published_perspective_media(array[contribution_public]);
  if seen <> 0 then
    raise exception 'FAIL anon read media for an unpublished perspective';
  end if;
  begin
    select count(*) into seen from storage.objects where bucket_id = 'human-archive-private';
    if seen <> 0 then
      raise exception 'FAIL anon listed private objects';
    end if;
  exception
    when insufficient_privilege then null;
  end;

  execute 'set local role postgres';
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  update public.perspective_contributions
  set moderation_status = 'published',
      moderation_reason = 'Published for the public media check.',
      human_authorship_attested = true,
      authorship_notice_version = 'human-authorship-v1',
      authorship_attested_at = now(),
      published_at = now()
  where id = contribution_public;

  execute 'set local role anon';
  select count(*) into seen from public.published_perspective_media(array[contribution_public]);
  if seen <> 1 then
    raise exception 'FAIL anon could not read published perspective media';
  end if;
  select count(*) into seen from storage.objects where bucket_id = 'human-archive-private' and name = path_public;
  if seen <> 1 then
    raise exception 'FAIL anon could not read a published perspective object';
  end if;
  select count(*) into seen from storage.objects where bucket_id = 'human-archive-private' and name = path_record;
  if seen <> 0 then
    raise exception 'FAIL anon read a private archive object';
  end if;

  execute 'set local role postgres';
  if not exists (select 1 from storage.objects where name = path_record) then
    raise exception 'FAIL owner A object disappeared after owner B delete attempt';
  end if;

  update storage.objects set created_at = now() - interval '25 hours' where name = path_orphan;
  perform set_config('request.jwt.claim.sub', user_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  cleaned := public.cleanup_abandoned_archive_media(user_a);
  if cleaned < 1 then
    raise exception 'FAIL abandoned unattached media was not cleaned';
  end if;
  execute 'set local role postgres';
  if exists (select 1 from storage.objects where name = path_orphan) then
    raise exception 'FAIL abandoned object remained after cleanup';
  end if;
  if not exists (select 1 from storage.objects where name = path_record) then
    raise exception 'FAIL cleanup deleted an attached object';
  end if;

  delete from public.life_events where id = event_a;
  if exists (select 1 from public.archive_media_attachments where storage_object_path = path_a) then
    raise exception 'FAIL event deletion left attachment metadata';
  end if;
  if exists (select 1 from storage.objects where name = path_a) then
    raise exception 'FAIL event deletion left a storage object';
  end if;

  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  update public.perspective_contributions
  set moderation_status = 'removed',
      moderation_reason = 'Removed for the media withdrawal check.'
  where id = contribution_public;
  if exists (select 1 from public.archive_media_attachments where storage_object_path = path_public) then
    raise exception 'FAIL removed contribution left attachment metadata';
  end if;
end;
$$;

rollback;
