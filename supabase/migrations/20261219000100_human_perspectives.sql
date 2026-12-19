create table if not exists public.perspective_contributions (
 id uuid primary key default gen_random_uuid(),
 owner_user_id uuid not null references auth.users(id) on delete cascade,
 contribution_type text not null check (contribution_type in ('reflection','question','idea','proposal')),
 title text not null check (char_length(btrim(title)) between 3 and 180),
 body text not null check (char_length(btrim(body)) between 20 and 20000),
 topic text not null default 'Human dignity and rights',
 visibility text not null default 'private' check (visibility in ('private','public')),
 moderation_status text not null default 'draft' check (moderation_status in ('draft','pending_review','published','returned','hidden','removed')),
 public_display_name text,
 publication_notice_version text,
 publication_confirmed_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 published_at timestamptz,
 constraint perspective_publication_state_check check (
  (visibility='private' and moderation_status in ('draft','returned','hidden','removed'))
  or (visibility='public' and moderation_status in ('pending_review','published','returned','hidden','removed'))
 )
);
create index if not exists perspective_public_feed_idx on public.perspective_contributions(published_at desc,id) where visibility='public' and moderation_status='published';
create index if not exists perspective_owner_updated_idx on public.perspective_contributions(owner_user_id,updated_at desc);
alter table public.perspective_contributions enable row level security;
revoke all on public.perspective_contributions from public,anon,authenticated;
grant select,insert,update,delete on public.perspective_contributions to authenticated;
grant select on public.perspective_contributions to anon;
create policy "Owners read own perspectives" on public.perspective_contributions for select to authenticated using(owner_user_id=(select auth.uid()));
create policy "Public read approved perspectives" on public.perspective_contributions for select to anon,authenticated using(visibility='public' and moderation_status='published');
create policy "Owners create private drafts or pending submissions" on public.perspective_contributions for insert to authenticated with check(
 owner_user_id=(select auth.uid()) and (
  (visibility='private' and moderation_status='draft')
  or (visibility='public' and moderation_status='pending_review'
      and publication_notice_version='human-perspectives-publication-v1'
      and publication_confirmed_at is not null)
 )
);
create policy "Owners update unpublished perspectives" on public.perspective_contributions for update to authenticated using(owner_user_id=(select auth.uid()) and moderation_status<>'published') with check(
 owner_user_id=(select auth.uid())
 and moderation_status in ('draft','pending_review','returned','hidden')
 and (
  (visibility='private' and moderation_status in ('draft','returned','hidden'))
  or (visibility='public' and moderation_status in ('pending_review','returned','hidden')
      and publication_notice_version='human-perspectives-publication-v1'
      and publication_confirmed_at is not null)
 )
);
create policy "Owners delete own perspectives" on public.perspective_contributions for delete to authenticated using(owner_user_id=(select auth.uid()));
create policy "Moderators update moderation state" on public.perspective_contributions for update to authenticated using((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true') with check((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');
create or replace function public.set_perspective_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
create trigger perspective_contributions_updated_at before update on public.perspective_contributions for each row execute function public.set_perspective_updated_at();
comment on table public.perspective_contributions is 'User-owned Human Perspectives; private by default, public only after moderator approval.';
