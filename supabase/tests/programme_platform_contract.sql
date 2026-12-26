-- Meaningful contract checks for the programme platform.
-- Run after migrations in a disposable database. This file does not use production data.
do $$
declare
  category_count integer;
  programme_count integer;
  missing_rls text;
  anon_owner_select boolean;
begin
  select count(*) into category_count from public.programme_categories where active;
  if category_count <> 47 then
    raise exception 'Expected 47 active programme subcategories, found %', category_count;
  end if;

  select count(distinct programme_key) into programme_count from public.programme_categories where active;
  if programme_count <> 7 then
    raise exception 'Expected 7 active programmes, found %', programme_count;
  end if;

  if exists (
    select 1
    from (values
      ('human_voice'),('human_memory'),('human_life'),('planet'),
      ('human_knowledge'),('human_cooperation'),('human_future')
    ) as expected(programme_key)
    where not exists (
      select 1 from public.programme_categories c
      where c.programme_key = expected.programme_key and c.active
    )
  ) then
    raise exception 'A required programme is missing active subcategories';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.perspective_contributions'::regclass
      and conname = 'perspective_public_human_authorship_check'
  ) then
    raise exception 'Missing public human-authorship constraint';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.perspective_contributions'::regclass
      and tgname = 'perspective_moderation_audit'
      and not tgisinternal
  ) then
    raise exception 'Missing contribution moderation audit trigger';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.perspective_comments'::regclass
      and tgname = 'perspective_comment_moderation_audit'
      and not tgisinternal
  ) then
    raise exception 'Missing comment moderation audit trigger';
  end if;

  select string_agg(relname, ', ') into missing_rls
  from pg_class
  where relnamespace = 'public'::regnamespace
    and relname in (
      'programme_categories','perspective_contributions','perspective_comments',
      'perspective_reports','perspective_moderation_events','perspective_appeals',
      'perspective_action_limits','perspective_comment_revisions','perspective_proposal_details',
      'perspective_proposal_lifecycle_events','perspective_thematic_collections',
      'perspective_thematic_collection_items','perspective_collection_events'
    )
    and not relrowsecurity;
  if missing_rls is not null then
    raise exception 'RLS is disabled on %', missing_rls;
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'programme_categories'
      and policyname = 'Public read active programme taxonomy'
  ) then
    raise exception 'Missing public taxonomy read policy';
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'programme_categories'
      and cmd <> 'SELECT'
  ) then
    raise exception 'Programme taxonomy must be read-only for clients';
  end if;

  select has_column_privilege('anon', 'public.perspective_contributions', 'owner_user_id', 'SELECT')
    into anon_owner_select;
  if anon_owner_select then
    raise exception 'Anonymous readers can select contribution owner identifiers';
  end if;

  if not has_column_privilege('anon', 'public.perspective_contributions', 'visibility', 'SELECT')
     or not has_column_privilege('anon', 'public.perspective_contributions', 'moderation_status', 'SELECT') then
    raise exception 'Anonymous readers cannot filter published contributions';
  end if;

  if has_table_privilege('authenticated', 'public.perspective_moderation_events', 'INSERT') then
    raise exception 'Authenticated clients can insert moderation events directly';
  end if;

  if has_table_privilege('authenticated', 'public.perspective_moderation_events', 'UPDATE')
     or has_table_privilege('authenticated', 'public.perspective_moderation_events', 'DELETE') then
    raise exception 'Moderation events are not append-only at the grant layer';
  end if;

  if not exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'protect_perspective_contribution_writes'
      and p.prosecdef
      and pg_get_functiondef(p.oid) ilike '%search_path%'
  ) then
    raise exception 'Contribution write protection must be SECURITY DEFINER with a fixed search_path';
  end if;


  if not exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'review_perspective_appeal'
      and p.prosecdef
      and pg_get_functiondef(p.oid) ilike '%set search_path%'
  ) then
    raise exception 'Appeal review must use a SECURITY DEFINER function with a fixed search_path';
  end if;

  if has_function_privilege('anon', 'public.review_perspective_appeal(uuid,uuid,text,text)', 'EXECUTE') then
    raise exception 'Anonymous/public callers can execute moderator appeal review';
  end if;

  if has_column_privilege('anon', 'public.perspective_comments', 'author_user_id', 'SELECT') then
    raise exception 'Anonymous readers can select comment author identifiers';
  end if;

  if has_column_privilege('authenticated', 'public.perspective_comments', 'author_user_id', 'SELECT') then
    raise exception 'Signed-in readers can select comment author identifiers';
  end if;

  if not has_function_privilege('authenticated', 'public.own_perspective_comments(uuid)', 'EXECUTE') then
    raise exception 'Signed-in authors cannot load their own comments privately';
  end if;

  if has_function_privilege('anon', 'public.own_perspective_comments(uuid)', 'EXECUTE') then
    raise exception 'Anonymous callers can execute the private own-comment lookup';
  end if;

  if not has_column_privilege('anon', 'public.perspective_comments', 'body', 'SELECT') then
    raise exception 'Anonymous readers cannot read published comment text';
  end if;

  if has_function_privilege('anon', 'public.transition_perspective_proposal(uuid,text,text)', 'EXECUTE') then
    raise exception 'Anonymous callers can change a proposal stage';
  end if;

  if has_table_privilege('anon', 'public.perspective_comment_revisions', 'SELECT') then
    raise exception 'Anonymous readers can read private comment revisions';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'perspective_comments'
      and policyname = 'Read published comments on published contributions'
  ) then
    raise exception 'Missing published-comment visibility policy';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'perspective_reports'
      and policyname = 'Users submit reports'
      and with_check ilike '%published%'
  ) then
    raise exception 'Report inserts are not limited to published targets';
  end if;
end;
$$;
