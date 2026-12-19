-- Human Perspectives Phase 4 RLS checks. Run only against a disposable database.
-- Do not run against production: this fixture inserts auth.users rows.

begin;

do $$
declare
  owner_id uuid := '11111111-1111-4111-8111-111111111111';
  other_id uuid := '22222222-2222-4222-8222-222222222222';
  editor_id uuid := '33333333-3333-4333-8333-333333333333';
  private_id uuid;
  pending_id uuid;
  published_id uuid;
  saved_collection_id uuid;
  unpublished_collection_id uuid;
  seen integer;
  created uuid;
begin
  insert into auth.users (id) values (owner_id), (other_id), (editor_id)
  on conflict (id) do nothing;

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  execute 'set local role authenticated';

  created := public.create_own_perspective_proposal(
    'Private water proposal', 'Environment and future generations', null,
    'Communities need a durable way to share scarce water fairly.',
    'Create a local stewardship council with transparent seasonal allocations.',
    'Households and farms', 'Allocation may reduce some uses', null, 'What evidence is missing?',
    'private', false
  );
  private_id := created;

  begin
    perform public.create_own_perspective_proposal(
      'Unconfirmed public proposal', 'Environment and future generations', 'Owner',
      'Communities need a durable way to share scarce water fairly.',
      'Create a local stewardship council with transparent seasonal allocations.',
      null, null, null, null, 'public', false
    );
    raise exception 'FAIL public proposal without confirmation was accepted';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  begin
    perform public.submit_own_perspective_proposal(private_id, 'Owner', false);
    raise exception 'FAIL private proposal submitted without confirmation';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  pending_id := public.create_own_perspective_proposal(
    'Pending public proposal', 'Environment and future generations', 'Owner',
    'Communities need a durable way to share scarce water fairly.',
    'Create a local stewardship council with transparent seasonal allocations.',
    null, null, null, null, 'public', true
  );
  published_id := public.create_own_perspective_proposal(
    'Soon published proposal', 'Environment and future generations', 'Owner',
    'Communities need a durable way to share scarce water fairly.',
    'Create a local stewardship council with transparent seasonal allocations.',
    null, null, null, null, 'public', true
  );

  select count(*) into seen from public.perspective_proposal_details where contribution_id = private_id;
  if seen <> 1 then raise exception 'FAIL owner cannot read own private proposal details'; end if;
  select count(*) into seen from public.perspective_contributions
    where id = private_id and visibility = 'private' and moderation_status = 'draft';
  if seen <> 1 then raise exception 'FAIL private proposal was not stored as a private draft'; end if;

  begin
    update public.perspective_proposal_details set lifecycle_status = 'archived' where contribution_id = private_id;
    raise exception 'FAIL owner updated lifecycle without the transition function';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  begin
    insert into public.perspective_moderation_audit(target_type, target_id, actor_user_id, action, reason)
    values ('proposal', private_id, owner_id, 'forged', 'owner insert');
    raise exception 'FAIL owner inserted an audit record directly';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  begin
    perform public.record_perspective_proposal_audit('proposal', private_id, 'forged', 'direct');
    raise exception 'FAIL owner executed the internal proposal audit writer';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  begin
    perform public.record_perspective_audit('proposal', private_id, 'forged', 'ordinary user');
    raise exception 'FAIL ordinary user wrote a moderation audit record';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  perform public.transition_own_perspective_proposal(private_id, 'discussing');
  select count(*) into seen from public.perspective_proposal_details
    where contribution_id = private_id and lifecycle_status = 'discussing';
  if seen <> 1 then raise exception 'FAIL owner transition did not persist'; end if;

  begin
    perform public.transition_own_perspective_proposal(private_id, 'exploring');
    raise exception 'FAIL invalid lifecycle edge discussing -> exploring was accepted';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  begin
    perform public.transition_own_perspective_proposal(private_id, 'published');
    raise exception 'FAIL invalid lifecycle status was accepted';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  begin
    perform public.transition_own_perspective_proposal(private_id, 'Exploring');
    raise exception 'FAIL mixed-case lifecycle status was accepted';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  begin
    perform public.edit_own_perspective(
      private_id, 'Hijacked proposal title',
      'This generic editor must not rewrite structured proposal details.',
      'Environment and future generations'
    );
    raise exception 'FAIL generic contribution editor updated a proposal';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  begin
    perform public.save_perspective_thematic_collection(
      'rls-water-stewardship', 'Water stewardship', 'A curated set of water proposals.',
      'Environment and future generations', true, 1, null
    );
    raise exception 'FAIL ordinary user created a collection';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', other_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', other_id, 'role', 'authenticated', 'app_metadata', json_build_object(), 'user_metadata', json_build_object('zakyron_moderator', true, 'zakyron_editor', true))::text, true);
  execute 'set local role authenticated';
  select count(*) into seen from public.perspective_proposal_details where contribution_id = private_id;
  if seen <> 0 then raise exception 'FAIL other account read a private proposal'; end if;
  select count(*) into seen from public.perspective_proposal_details where contribution_id = pending_id;
  if seen <> 0 then raise exception 'FAIL other account read a pending proposal'; end if;
  select count(*) into seen from public.perspective_moderation_audit;
  if seen <> 0 then raise exception 'FAIL other account read moderation audit records'; end if;
  begin
    perform public.transition_own_perspective_proposal(private_id, 'testing');
    raise exception 'FAIL other account transitioned someone else''s proposal';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  begin
    perform public.update_own_perspective_proposal(
      private_id, 'Stolen edit', 'Environment and future generations', 'Other',
      'Communities need a durable way to share scarce water fairly.',
      'Create a local stewardship council with transparent seasonal allocations.',
      null, null, null, null
    );
    raise exception 'FAIL other account edited someone else''s proposal';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  begin
    perform public.submit_own_perspective_proposal(private_id, 'Other', true);
    raise exception 'FAIL other account submitted someone else''s proposal';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  begin
    perform public.moderate_perspective_proposal_lifecycle(private_id, 'archived', 'forged');
    raise exception 'FAIL user_metadata moderated a proposal lifecycle';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  begin
    perform public.save_perspective_thematic_collection(
      'forged-theme', 'Forged theme', 'An ordinary user should not curate collections.',
      'Environment and future generations', true, 1, null
    );
    raise exception 'FAIL user_metadata created a collection';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  execute 'reset role';

  execute 'set local role anon';
  select count(*) into seen from public.perspective_proposal_details where contribution_id in (private_id, pending_id, published_id);
  if seen <> 0 then raise exception 'FAIL anon read unpublished proposal details'; end if;
  select count(*) into seen from public.perspective_contributions where id in (private_id, pending_id, published_id);
  if seen <> 0 then raise exception 'FAIL anon read unpublished proposal contributions'; end if;
  begin
    perform public.create_own_perspective_proposal(
      'Anon proposal', 'Environment and future generations', null,
      'Communities need a durable way to share scarce water fairly.',
      'Create a local stewardship council with transparent seasonal allocations.',
      null, null, null, null, 'private', false
    );
    raise exception 'FAIL anon created a proposal';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', editor_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', editor_id, 'role', 'authenticated', 'app_metadata', json_build_object('zakyron_moderator', true, 'zakyron_editor', true))::text, true);
  execute 'set local role authenticated';
  update public.perspective_contributions
    set moderation_status = 'published', published_at = now()
    where id = published_id;
  saved_collection_id := public.save_perspective_thematic_collection(
    'rls-water-stewardship', 'Water stewardship', 'A curated set of water proposals.',
    'Environment and future generations', true, 1, null
  );
  unpublished_collection_id := public.save_perspective_thematic_collection(
    'rls-draft-theme', 'Draft theme', 'An unpublished editorial collection.',
    'Environment and future generations', false, 2, null
  );
  perform public.add_perspective_thematic_collection_item(saved_collection_id, published_id, 1);
  begin
    perform public.add_perspective_thematic_collection_item(saved_collection_id, private_id, 2);
    raise exception 'FAIL editor added a private proposal to a collection';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  begin
    perform public.add_perspective_thematic_collection_item(saved_collection_id, pending_id, 3);
    raise exception 'FAIL editor added a pending proposal to a collection';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  perform public.add_perspective_thematic_collection_item(unpublished_collection_id, published_id, 1);
  perform public.moderate_perspective_proposal_lifecycle(published_id, 'researching', 'Editor stage note');
  begin
    perform public.moderate_perspective_proposal_lifecycle(published_id, 'ranked', 'invalid');
    raise exception 'FAIL moderator accepted an invalid lifecycle status';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  select count(*) into seen from public.perspective_moderation_audit
    where target_id = published_id and action = 'lifecycle:researching';
  if seen < 1 then raise exception 'FAIL moderator lifecycle change was not audited'; end if;
  execute 'reset role';

  execute 'set local role anon';
  select count(*) into seen from public.perspective_proposal_details where contribution_id = published_id;
  if seen <> 1 then raise exception 'FAIL anon cannot read published proposal details'; end if;
  select count(*) into seen from public.perspective_proposal_details where contribution_id in (private_id, pending_id);
  if seen <> 0 then raise exception 'FAIL anon read private or pending proposal details'; end if;
  select count(*) into seen from public.perspective_contributions where id = pending_id;
  if seen <> 0 then raise exception 'FAIL anon read a pending proposal contribution'; end if;
  select count(*) into seen from public.perspective_thematic_collections where id = saved_collection_id;
  if seen <> 1 then raise exception 'FAIL anon cannot read a published collection'; end if;
  select count(*) into seen from public.perspective_thematic_collections where id = unpublished_collection_id;
  if seen <> 0 then raise exception 'FAIL anon read an unpublished collection'; end if;
  select count(*) into seen from public.perspective_thematic_collection_items where collection_id = saved_collection_id;
  if seen <> 1 then raise exception 'FAIL anon saw unpublished collection items or missed the published item'; end if;
  select count(*) into seen from public.perspective_thematic_collection_items where collection_id = unpublished_collection_id;
  if seen <> 0 then raise exception 'FAIL anon read items from an unpublished collection'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  execute 'set local role authenticated';
  if public.update_own_perspective_proposal(
    published_id, 'Updated public proposal', 'Environment and future generations', 'Owner',
    'Communities need a durable way to share scarce water fairly.',
    'Create a local stewardship council with transparent seasonal allocations and review.',
    null, null, null, null
  ) <> 'updated_pending_review' then
    raise exception 'FAIL public proposal edit did not return to review';
  end if;
  execute 'reset role';

  select count(*) into seen from public.perspective_contributions
    where id = published_id and moderation_status = 'pending_review' and published_at is null;
  if seen <> 1 then raise exception 'FAIL public proposal edit stayed published'; end if;

  execute 'set local role anon';
  select count(*) into seen from public.perspective_proposal_details where contribution_id = published_id;
  if seen <> 0 then raise exception 'FAIL edited public proposal remained publicly readable'; end if;
  select count(*) into seen from public.perspective_thematic_collection_items where collection_id = saved_collection_id;
  if seen <> 0 then raise exception 'FAIL edited public proposal remained in a published collection'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated', 'app_metadata', json_build_object())::text, true);
  execute 'set local role authenticated';
  perform public.submit_own_perspective_proposal(private_id, 'Owner', true);
  select count(*) into seen from public.perspective_contributions
    where id = private_id and visibility = 'public' and moderation_status = 'pending_review';
  if seen <> 1 then raise exception 'FAIL confirmed private proposal did not enter review'; end if;
  execute 'reset role';

  execute 'set local role anon';
  select count(*) into seen from public.perspective_proposal_details where contribution_id = private_id;
  if seen <> 0 then raise exception 'FAIL newly submitted proposal appeared publicly before approval'; end if;
  execute 'reset role';
end $$;

rollback;
