-- Role-based programme platform checks.
-- Uses fixture accounts only. The transaction is rolled back.
begin;

do $$
declare
  owner_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  stranger_id uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  moderator_id uuid := 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  private_id uuid;
  public_id uuid;
  owner_comment_id uuid;
  reply_id uuid;
  other_public_id uuid;
  seen integer;
  leaked text;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    ('00000000-0000-0000-0000-000000000000', owner_id, 'authenticated', 'authenticated', 'programme-owner@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', stranger_id, 'authenticated', 'authenticated', 'programme-stranger@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', moderator_id, 'authenticated', 'authenticated', 'programme-moderator@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"],"zakyron_moderator":true}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');

  insert into public.perspective_contributions (
    owner_user_id, contribution_type, title, body, topic, visibility, moderation_status,
    programme_key, subcategory_key, human_authorship_attested, authorship_notice_version, authorship_attested_at
  ) values (
    owner_id, 'reflection', 'Private fixture contribution', 'This private contribution must stay hidden from other people.',
    'Human dignity and rights', 'private', 'draft', 'human_voice', 'lived_experience', true, 'human-authorship-v1', now()
  ) returning id into private_id;

  insert into public.perspective_contributions (
    owner_user_id, contribution_type, title, body, topic, visibility, moderation_status,
    programme_key, subcategory_key, public_display_name, publication_notice_version, publication_confirmed_at,
    human_authorship_attested, authorship_notice_version, authorship_attested_at, published_at
  ) values (
    owner_id, 'question', 'Published fixture contribution', 'This published contribution is available for public dialogue.',
    'Human dignity and rights', 'public', 'published', 'human_knowledge', 'open_knowledge',
    'A ZAKYRON contributor', 'human-perspectives-publication-v1', now(), true, 'human-authorship-v1', now(), now()
  ) returning id into public_id;

  insert into public.perspective_contributions (
    owner_user_id, contribution_type, title, body, topic, visibility, moderation_status,
    programme_key, subcategory_key, public_display_name, publication_notice_version, publication_confirmed_at,
    human_authorship_attested, authorship_notice_version, authorship_attested_at, published_at
  ) values (
    stranger_id, 'idea', 'Second published contribution', 'This second published contribution is used to test reply boundaries.',
    'Science and technology', 'public', 'published', 'human_future', 'future_generations',
    'Another contributor', 'human-perspectives-publication-v1', now(), true, 'human-authorship-v1', now(), now()
  ) returning id into other_public_id;

  -- Anonymous visitor
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';

  select count(*) into seen from public.perspective_contributions where id = private_id;
  if seen <> 0 then raise exception 'FAIL anonymous visitor read a private contribution'; end if;
  select count(*) into seen from public.perspective_contributions where id = public_id;
  if seen <> 1 then raise exception 'FAIL anonymous visitor could not read a published contribution'; end if;
  select count(*) into seen
  from public.perspective_contributions
  where visibility = 'public' and moderation_status = 'published' and id = public_id;
  if seen <> 1 then raise exception 'FAIL anonymous visitor could not filter published contributions'; end if;
  select count(*) into seen
  from public.perspective_contributions
  where visibility = 'public' and moderation_status = 'published' and id = private_id;
  if seen <> 0 then raise exception 'FAIL anonymous published filter leaked a private contribution'; end if;
  begin
    select owner_user_id::text into leaked from public.perspective_contributions where id = public_id;
    raise exception 'FAIL anonymous visitor selected owner_user_id';
  exception
    when insufficient_privilege then null;
    when undefined_column then null;
  end;
  select count(*) into seen from public.programme_categories where active;
  if seen <> 47 then raise exception 'FAIL anonymous visitor could not read the programme taxonomy'; end if;
  begin
    insert into public.perspective_comments(contribution_id, author_user_id, body)
    values (public_id, owner_id, 'Anonymous comment');
    raise exception 'FAIL anonymous comment insert was allowed';
  exception
    when insufficient_privilege then null;
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  -- Contribution owner
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  execute 'set local role authenticated';

  select count(*) into seen from public.perspective_contributions where id = private_id;
  if seen <> 1 then raise exception 'FAIL owner could not read own private contribution'; end if;

  insert into public.perspective_contributions (
    owner_user_id, contribution_type, title, body, topic, visibility, moderation_status,
    programme_key, subcategory_key
  ) values (
    owner_id, 'reflection', 'Private draft without public attestation', 'This private draft should save without a public authorship ceremony.',
    'Human dignity and rights', 'private', 'draft', 'human_voice', 'lived_experience'
  );

  insert into public.perspective_contributions (
    owner_user_id, contribution_type, title, body, topic, visibility, moderation_status,
    programme_key, subcategory_key, publication_notice_version, publication_confirmed_at
  ) values (
    owner_id, 'reflection', 'Pending staff authorship review', 'This public submission waits for staff to decide whether it is human-authored.',
    'Human dignity and rights', 'public', 'pending_review', 'human_voice', 'lived_experience',
    'human-perspectives-publication-v1', now()
  );
  select count(*) into seen
  from public.perspective_contributions
  where owner_user_id = owner_id
    and title = 'Pending staff authorship review'
    and moderation_status = 'pending_review'
    and human_authorship_attested = false;
  if seen <> 1 then raise exception 'FAIL public submission did not wait for staff authorship review'; end if;

  begin
    update public.perspective_contributions
      set moderation_status = 'published', visibility = 'public'
      where id = private_id;
    raise exception 'FAIL owner published their own contribution';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  insert into public.perspective_comments(contribution_id, author_user_id, body, moderation_status)
  values (public_id, owner_id, 'A pending owner comment for review.', 'published')
  returning id into owner_comment_id;
  select moderation_status into leaked from public.perspective_comments where id = owner_comment_id;
  if leaked <> 'pending_review' then raise exception 'FAIL new comment was not forced to pending review'; end if;

  -- Unrelated authenticated user
  perform set_config('request.jwt.claim.sub', stranger_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', stranger_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);

  select count(*) into seen from public.perspective_contributions where id = private_id;
  if seen <> 0 then raise exception 'FAIL unrelated user read a private contribution'; end if;
  select count(*) into seen from public.perspective_comments where id = owner_comment_id;
  if seen <> 0 then raise exception 'FAIL unrelated user read a pending comment'; end if;

  begin
    update public.perspective_contributions set title = 'Hijacked title' where id = public_id;
    get diagnostics seen = row_count;
    if seen <> 0 then raise exception 'FAIL unrelated user updated another contribution'; end if;
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  begin
    insert into public.perspective_reports(reporter_user_id, contribution_id, reason)
    values (stranger_id, private_id, 'privacy');
    raise exception 'FAIL report against a private contribution was allowed';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  insert into public.perspective_comments(contribution_id, author_user_id, body)
  values (public_id, stranger_id, 'A stranger comment awaiting review.');

  -- Moderator publishes the owner comment, then a reply boundary is tested.
  perform set_config('request.jwt.claim.sub', moderator_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', moderator_id, 'role', 'authenticated', 'app_metadata', json_build_object('zakyron_moderator', true))::text, true);

  update public.perspective_comments
    set moderation_status = 'published', moderation_reason = 'Fits the public dialogue standard.'
    where id = owner_comment_id;
  select count(*) into seen from public.perspective_moderation_events where perspective_moderation_events.comment_id = owner_comment_id and decision = 'published';
  if seen <> 1 then raise exception 'FAIL comment moderation did not append an audit event'; end if;

  begin
    update public.perspective_moderation_events set reason = 'rewritten' where perspective_moderation_events.comment_id = owner_comment_id;
    raise exception 'FAIL moderation event update was allowed';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub', stranger_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', stranger_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);

  insert into public.perspective_comments(contribution_id, parent_comment_id, author_user_id, body)
  values (public_id, owner_comment_id, stranger_id, 'A one-level reply on the same contribution.')
  returning id into reply_id;

  begin
    insert into public.perspective_comments(contribution_id, parent_comment_id, author_user_id, body)
    values (other_public_id, owner_comment_id, stranger_id, 'This reply tries to cross contribution boundaries.');
    raise exception 'FAIL cross-contribution reply was allowed';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  begin
    insert into public.perspective_comments(contribution_id, parent_comment_id, author_user_id, body)
    values (public_id, reply_id, stranger_id, 'This reply tries to create a second level.');
    raise exception 'FAIL second-level reply was allowed';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  insert into public.perspective_reports(reporter_user_id, comment_id, reason, details)
  values (owner_id, owner_comment_id, 'other', 'Fixture report against a published comment.');

  perform set_config('request.jwt.claim.sub', stranger_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', stranger_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  select count(*) into seen from public.perspective_reports where reporter_user_id = owner_id;
  if seen <> 0 then raise exception 'FAIL stranger read another user report'; end if;

  perform set_config('request.jwt.claim.sub', moderator_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', moderator_id, 'role', 'authenticated', 'app_metadata', json_build_object('zakyron_moderator', true))::text, true);
  select count(*) into seen from public.perspective_reports where reporter_user_id = owner_id;
  if seen < 1 then raise exception 'FAIL moderator could not read reports'; end if;

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  update public.perspective_contributions
    set visibility = 'private', moderation_status = 'draft'
    where id = public_id;
  select moderation_status into leaked from public.perspective_contributions where id = public_id;
  if leaked <> 'draft' then raise exception 'FAIL owner could not unpublish a published contribution'; end if;

  begin
    update public.perspective_contributions
      set visibility = 'public', moderation_status = 'published',
          publication_notice_version = 'human-perspectives-publication-v1',
          publication_confirmed_at = now()
      where id = public_id;
    raise exception 'FAIL owner republished without review';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  -- Staff publication records the authorship confirmation. Contributors do not re-attest.
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{}', true);
  update public.perspective_contributions
    set human_authorship_attested = false, authorship_notice_version = null, authorship_attested_at = null,
        visibility = 'public', moderation_status = 'pending_review',
        publication_notice_version = 'human-perspectives-publication-v1', publication_confirmed_at = now()
    where id = private_id;
  perform set_config('request.jwt.claim.sub', moderator_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', moderator_id, 'role', 'authenticated', 'app_metadata', json_build_object('zakyron_moderator', true))::text, true);
  execute 'set local role authenticated';
  update public.perspective_contributions
    set moderation_status = 'published', moderation_reason = 'Staff confirmed human authorship.'
    where id = private_id;
  get diagnostics seen = row_count;
  if seen <> 1 then raise exception 'FAIL staff could not publish a pending submission'; end if;
  execute 'reset role';
  select count(*) into seen
  from public.perspective_contributions
  where id = private_id
    and moderation_status = 'published'
    and human_authorship_attested = true
    and authorship_notice_version = 'human-authorship-v1'
    and authorship_attested_at is not null;
  if seen <> 1 then raise exception 'FAIL staff publication did not record authorship confirmation'; end if;
  execute 'set local role authenticated';

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  execute 'set local role authenticated';
  delete from public.perspective_contributions where id = public_id;
  get diagnostics seen = row_count;
  if seen <> 1 then raise exception 'FAIL owner could not delete a contribution that still had moderation history'; end if;
  execute 'reset role';
  select count(*) into seen
  from public.perspective_moderation_events
  where decision = 'published' and comment_id is null and contribution_id is null;
  if seen < 1 then raise exception 'FAIL moderation history was not retained after contribution deletion'; end if;
  execute 'set local role authenticated';
  begin
    update public.perspective_moderation_events set reason = 'rewritten' where decision = 'published';
    raise exception 'FAIL retained moderation event update was allowed';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;
end;
$$;


-- Atomic appeal review: contributor-only submission, moderator-only decision,
-- and a failed/mismatched decision must leave the appeal open.
do $$
declare
  owner_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  stranger_id uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  moderator_id uuid := 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  contribution_id uuid;
  appeal_id uuid;
  current_status text;
  current_visibility text;
  fixture_owner uuid;
  fixture_status text;
begin
  execute 'reset role';
  -- RESET ROLE restores postgres, but transaction-local JWT claims from the previous
  -- DO block remain. The contribution write trigger rewrites owner_user_id to
  -- auth.uid() whenever a JWT actor is present, so leftover claims must be cleared
  -- before this fixture insert.
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', '', true);
  perform set_config('request.jwt.claims', '', true);
  if (select auth.uid()) is not null then
    raise exception 'FAIL leftover JWT remained after clearing appeal fixture context';
  end if;
  if current_user <> 'postgres' then
    raise exception 'FAIL appeal fixture insert is not running as postgres';
  end if;

  insert into public.perspective_contributions (
    owner_user_id, contribution_type, title, body, topic, visibility, moderation_status,
    programme_key, subcategory_key, human_authorship_attested, authorship_notice_version, authorship_attested_at,
    publication_notice_version, publication_confirmed_at, moderation_reason
  ) values (
    owner_id, 'proposal', 'Appeal fixture contribution', 'A contribution used to verify atomic second review decisions.',
    'Human dignity and rights', 'public', 'removed', 'human_voice', 'lived_experience',
    true, 'human-authorship-v1', now(), 'human-perspectives-publication-v1', now(), 'Original removal decision.'
  ) returning id into contribution_id;

  select owner_user_id, moderation_status into fixture_owner, fixture_status
  from public.perspective_contributions
  where id = contribution_id;
  if fixture_owner is distinct from owner_id then
    raise exception 'FAIL appeal fixture owner is %, expected %', fixture_owner, owner_id;
  end if;
  if fixture_status <> 'removed' then
    raise exception 'FAIL appeal fixture status is %, expected removed', fixture_status;
  end if;

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  execute 'set local role authenticated';
  if (select auth.uid()) is distinct from owner_id then
    raise exception 'FAIL appeal insert actor is %, expected owner %', (select auth.uid()), owner_id;
  end if;
  if current_user <> 'authenticated' then
    raise exception 'FAIL appeal insert is not running as authenticated';
  end if;
  insert into public.perspective_appeals(contribution_id, appellant_user_id, reason)
  values (contribution_id, owner_id, 'Please reconsider this removal decision.')
  returning id into appeal_id;

  -- The contributor cannot execute a moderator decision.
  begin
    perform public.review_perspective_appeal(appeal_id, contribution_id, 'overturned', 'Unauthorized review attempt.');
    raise exception 'FAIL contributor executed moderator appeal review';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub', moderator_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', moderator_id, 'role', 'authenticated', 'app_metadata', json_build_object('zakyron_moderator', true))::text, true);

  -- Mismatched contribution id fails before either row is changed.
  begin
    perform public.review_perspective_appeal(appeal_id, gen_random_uuid(), 'overturned', 'Mismatched record test.');
    raise exception 'FAIL mismatched appeal target was accepted';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  select status into current_status from public.perspective_appeals where id = appeal_id;
  if current_status <> 'open' then raise exception 'FAIL failed appeal review changed appeal status'; end if;

  perform public.review_perspective_appeal(appeal_id, contribution_id, 'overturned', 'Second review restores the contribution to review.');
  select status into current_status from public.perspective_appeals where id = appeal_id;
  if current_status <> 'overturned' then raise exception 'FAIL appeal decision was not recorded'; end if;
  select moderation_status, visibility into current_status, current_visibility
  from public.perspective_contributions where id = contribution_id;
  if current_status <> 'pending_review' or current_visibility <> 'public' then
    raise exception 'FAIL overturned appeal did not return contribution to pending review';
  end if;
end;
$$;



-- Contributor-controlled discussion closure is enforced by the database.
do $
declare
  owner_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  stranger_id uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  contribution_id uuid;
  comment_id uuid;
  current_status text;
begin
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', '', true);
  perform set_config('request.jwt.claims', '', true);

  insert into public.perspective_contributions (
    owner_user_id, contribution_type, title, body, topic, visibility, moderation_status,
    programme_key, subcategory_key, public_display_name, publication_notice_version, publication_confirmed_at,
    human_authorship_attested, authorship_notice_version, authorship_attested_at, published_at
  ) values (
    owner_id, 'question', 'Discussion closure fixture', 'A published perspective used to verify contributor-controlled discussion closure.',
    'Human dignity and rights', 'public', 'published', 'human_voice', 'lived_experience',
    'A ZAKYRON contributor', 'human-perspectives-publication-v1', now(), true, 'human-authorship-v1', now(), now()
  ) returning id into contribution_id;

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  execute 'set local role authenticated';
  perform public.set_perspective_discussion_status(contribution_id, 'closed');
  execute 'reset role';

  select discussion_status into current_status
  from public.perspective_contributions where id = contribution_id;
  if current_status <> 'closed' then
    raise exception 'FAIL contributor could not close their own discussion';
  end if;

  perform set_config('request.jwt.claim.sub', stranger_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', stranger_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  execute 'set local role authenticated';

  begin
    insert into public.perspective_comments(contribution_id, author_user_id, body)
    values (contribution_id, stranger_id, 'This response must be rejected while discussion is closed.');
    raise exception 'FAIL closed discussion accepted a new comment';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;

  begin
    perform public.set_perspective_discussion_status(contribution_id, 'open');
    raise exception 'FAIL a non-owner reopened another contributor discussion';
  exception
    when others then
      if sqlerrm ilike 'FAIL %' then raise; end if;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  execute 'set local role authenticated';
  perform public.set_perspective_discussion_status(contribution_id, 'open');
  insert into public.perspective_comments(contribution_id, author_user_id, body)
  values (contribution_id, owner_id, 'This response should enter human review after reopening.')
  returning id into comment_id;
  execute 'reset role';

  select moderation_status into current_status
  from public.perspective_comments where id = comment_id;
  if current_status <> 'pending_review' then
    raise exception 'FAIL reopened discussion did not place the new response in human review';
  end if;

  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  select discussion_status into current_status
  from public.perspective_contributions where id = contribution_id;
  if current_status <> 'open' then
    raise exception 'FAIL anonymous readers cannot see the safe discussion status';
  end if;
end;
$;

rollback;
