-- Human Perspectives Phase 2: authenticated discussion and abuse reporting.
create table if not exists public.perspective_comments (
 id uuid primary key default gen_random_uuid(),
 perspective_id uuid not null references public.perspective_contributions(id) on delete cascade,
 author_user_id uuid not null references auth.users(id) on delete cascade,
 parent_comment_id uuid references public.perspective_comments(id) on delete cascade,
 body text not null check (char_length(btrim(body)) between 2 and 4000),
 moderation_status text not null default 'visible' check (moderation_status in ('visible','hidden','removed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists perspective_comments_thread_idx on public.perspective_comments(perspective_id,created_at) where moderation_status='visible';
create index if not exists perspective_comments_parent_idx on public.perspective_comments(parent_comment_id,created_at) where moderation_status='visible';

create or replace function public.validate_perspective_comment()
returns trigger language plpgsql security invoker set search_path=public as $$
declare parent_row public.perspective_comments%rowtype;
begin
 if not exists(select 1 from public.perspective_contributions p where p.id=new.perspective_id and p.visibility='public' and p.moderation_status='published') then
  raise exception 'Discussion is only available on published perspectives';
 end if;
 if new.parent_comment_id is not null then
  select * into parent_row from public.perspective_comments where id=new.parent_comment_id;
  if not found or parent_row.perspective_id<>new.perspective_id or parent_row.parent_comment_id is not null then
   raise exception 'Replies must target a top-level comment on the same perspective';
  end if;
 end if;
 return new;
end;
$$;
drop trigger if exists perspective_comments_validate on public.perspective_comments;
create trigger perspective_comments_validate before insert or update of perspective_id,parent_comment_id on public.perspective_comments for each row execute function public.validate_perspective_comment();

alter table public.perspective_comments enable row level security;
revoke all on public.perspective_comments from public,anon,authenticated;
grant select,insert,update,delete on public.perspective_comments to authenticated;
grant select on public.perspective_comments to anon;
create policy "Read visible comments on published perspectives" on public.perspective_comments for select to anon,authenticated
 using(moderation_status='visible' and exists(select 1 from public.perspective_contributions p where p.id=perspective_id and p.visibility='public' and p.moderation_status='published'));
create policy "Signed in users comment on published perspectives" on public.perspective_comments for insert to authenticated
 with check(author_user_id=(select auth.uid()) and moderation_status='visible' and exists(select 1 from public.perspective_contributions p where p.id=perspective_id and p.visibility='public' and p.moderation_status='published'));
create policy "Authors edit own visible comments" on public.perspective_comments for update to authenticated
 using(author_user_id=(select auth.uid()) and moderation_status='visible')
 with check(author_user_id=(select auth.uid()) and moderation_status='visible');
create policy "Authors delete own comments" on public.perspective_comments for delete to authenticated using(author_user_id=(select auth.uid()));
create policy "Moderators moderate comments" on public.perspective_comments for update to authenticated
 using((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true')
 with check((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

create table if not exists public.perspective_comment_reports (
 id uuid primary key default gen_random_uuid(),
 comment_id uuid not null references public.perspective_comments(id) on delete cascade,
 reporter_user_id uuid not null references auth.users(id) on delete cascade,
 reason text not null check(reason in ('harassment','hate_or_discrimination','personal_information','spam','threat_or_violence','other')),
 details text check(details is null or char_length(details)<=1200),
 status text not null default 'open' check(status in ('open','reviewed','actioned','dismissed')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null,
 unique(comment_id,reporter_user_id)
);
create index if not exists perspective_comment_reports_queue_idx on public.perspective_comment_reports(created_at) where status='open';
alter table public.perspective_comment_reports enable row level security;
revoke all on public.perspective_comment_reports from public,anon,authenticated;
grant select,insert,update on public.perspective_comment_reports to authenticated;
create policy "Reporters can view their reports" on public.perspective_comment_reports for select to authenticated using(reporter_user_id=(select auth.uid()));
create policy "Users can report comments once" on public.perspective_comment_reports for insert to authenticated
 with check(reporter_user_id=(select auth.uid()) and status='open' and exists(select 1 from public.perspective_comments c join public.perspective_contributions p on p.id=c.perspective_id where c.id=comment_id and c.moderation_status='visible' and p.visibility='public' and p.moderation_status='published'));
create policy "Moderators review reports" on public.perspective_comment_reports for select to authenticated
 using((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');
create policy "Moderators update reports" on public.perspective_comment_reports for update to authenticated
 using((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true')
 with check((auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

comment on table public.perspective_comments is 'Authenticated, one-level discussion on approved public Human Perspectives.';
comment on table public.perspective_comment_reports is 'Private abuse reports, visible only to reporter and authorized moderators.';
