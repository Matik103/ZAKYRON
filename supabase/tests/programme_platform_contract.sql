-- Structural contract checks for the programme platform migration.
-- Run after applying migrations in a disposable Supabase test database.
do $$
declare
  category_count integer;
begin
  select count(*) into category_count from public.programme_categories where active;
  if category_count <> 47 then
    raise exception 'Expected 47 active programme subcategories, found %', category_count;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid='public.perspective_contributions'::regclass
      and conname='perspective_public_human_authorship_check'
  ) then
    raise exception 'Missing public human-authorship constraint';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid='public.perspective_contributions'::regclass
      and tgname='perspective_moderation_audit'
      and not tgisinternal
  ) then
    raise exception 'Missing moderation audit trigger';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='perspective_comments'
      and policyname='Read published comments on published contributions'
  ) then
    raise exception 'Missing published-comment visibility policy';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='perspective_reports'
      and policyname='Moderators manage reports'
  ) then
    raise exception 'Missing moderator-only report policy';
  end if;

  if exists (
    select programme_key from public.programme_categories
    where active group by programme_key having count(*)=0
  ) then
    raise exception 'A programme has no active subcategories';
  end if;
end;
$$;
