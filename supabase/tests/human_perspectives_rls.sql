-- Human Perspectives RLS checks. Run only against a disposable database.
-- Do not run against production: this fixture inserts auth.users rows.

begin;

do $$
declare
  owner_id uuid := '11111111-1111-4111-8111-111111111111';
  other_id uuid := '22222222-2222-4222-8222-222222222222';
  moderator_id uuid := '33333333-3333-4333-8333-333333333333';
  private_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  pending_id uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  published_id uuid := 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  visible_comment uuid := 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  hidden_comment uuid := 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  report_id uuid := 'ffffffff-ffff-4fff-8fff-ffffffffffff';
  seen integer;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    ('00000000-0000-0000-0000-000000000000', owner_id, 'authenticated', 'authenticated', 'perspectives-owner@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', other_id, 'authenticated', 'authenticated', 'perspectives-other@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"zakyron_moderator":true}'::jsonb, now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', moderator_id, 'authenticated', 'authenticated', 'perspectives-moderator@example.invalid', extensions.crypt('test-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"],"zakyron_moderator":true}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');

  insert into public.perspective_contributions(id, owner_user_id, contribution_type, title, body, visibility, moderation_status, publication_notice_version, publication_confirmed_at, published_at)
  values
    (private_id, owner_id, 'reflection', 'Private draft title', 'This private draft belongs only to the first account holder.', 'private', 'draft', null, null, null),
    (pending_id, owner_id, 'question', 'Pending public title', 'This pending submission is waiting for a human moderator review.', 'public', 'pending_review', 'human-perspectives-publication-v1', now(), null),
    (published_id, owner_id, 'idea', 'Published public title', 'This published contribution is visible to the public after review.', 'public', 'published', 'human-perspectives-publication-v1', now(), now());

  insert into public.perspective_comments(id, perspective_id, author_user_id, body, moderation_status)
  values
    (visible_comment, published_id, other_id, 'A visible top-level comment.', 'visible'),
    (hidden_comment, published_id, other_id, 'A hidden top-level comment.', 'hidden');

  insert into public.perspective_comment_reports(id, comment_id, reporter_user_id, reason, details)
  values (report_id, visible_comment, owner_id, 'spam', 'Looks automated.');

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  execute 'set local role authenticated';
  select count(*) into seen from public.perspective_contributions where id = private_id;
  if seen <> 1 then raise exception 'FAIL owner cannot read own private draft'; end if;
  begin
    update public.perspective_contributions set moderation_status = 'published', published_at = now() where id = pending_id;
    raise exception 'FAIL owner cannot self-publish';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', other_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', other_id, 'role', 'authenticated', 'app_metadata', json_build_object(), 'user_metadata', json_build_object('zakyron_moderator', true))::text, true);
  execute 'set local role authenticated';
  select count(*) into seen from public.perspective_contributions where id = private_id;
  if seen <> 0 then raise exception 'FAIL other account cannot read private drafts'; end if;
  select count(*) into seen from public.perspective_comment_reports where id = report_id;
  if seen <> 0 then raise exception 'FAIL other account cannot read someone else''s report'; end if;
  update public.perspective_contributions set moderation_status = 'published' where id = pending_id;
  get diagnostics seen = row_count;
  if seen <> 0 then raise exception 'FAIL user_metadata cannot moderate'; end if;
  begin
    insert into public.perspective_comments(perspective_id, author_user_id, body, parent_comment_id)
    values (published_id, other_id, 'Reply to hidden parent should fail.', hidden_comment);
    raise exception 'FAIL replies to hidden comments are rejected';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  insert into public.perspective_comments(id, perspective_id, author_user_id, body, parent_comment_id)
  values ('12121212-1212-4121-8121-121212121212', published_id, other_id, 'A first-level reply.', visible_comment);
  begin
    insert into public.perspective_comments(perspective_id, author_user_id, body, parent_comment_id)
    values (published_id, other_id, 'Nested reply should fail.', '12121212-1212-4121-8121-121212121212');
    raise exception 'FAIL nested replies are rejected';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', moderator_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', moderator_id, 'role', 'authenticated', 'app_metadata', json_build_object('zakyron_moderator', true))::text, true);
  execute 'set local role authenticated';
  select count(*) into seen from public.perspective_contributions where id = pending_id;
  if seen <> 1 then raise exception 'FAIL moderator reads pending submissions'; end if;
  update public.perspective_contributions set moderation_status = 'published', published_at = now() where id = pending_id;
  get diagnostics seen = row_count;
  if seen <> 1 then raise exception 'FAIL moderator can publish a pending contribution'; end if;
  execute 'reset role';
end $$;

rollback;
