-- Tighten Human Perspectives function search_path and RLS initplans.

create or replace function public.set_perspective_updated_at()
returns trigger
language plpgsql
set search_path=public
as $$
begin
  new.updated_at=now();
  return new;
end;
$$;

drop policy if exists "Moderators update moderation state" on public.perspective_contributions;
create policy "Moderators update moderation state"
on public.perspective_contributions
for update to authenticated
using ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true')
with check ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

drop policy if exists "Moderators read all perspectives" on public.perspective_contributions;
create policy "Moderators read all perspectives"
on public.perspective_contributions
for select to authenticated
using ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

drop policy if exists "Moderators moderate comments" on public.perspective_comments;
create policy "Moderators moderate comments"
on public.perspective_comments
for update to authenticated
using ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true')
with check ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

drop policy if exists "Moderators read all comments" on public.perspective_comments;
create policy "Moderators read all comments"
on public.perspective_comments
for select to authenticated
using ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

drop policy if exists "Moderators review reports" on public.perspective_comment_reports;
create policy "Moderators review reports"
on public.perspective_comment_reports
for select to authenticated
using ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');

drop policy if exists "Moderators update reports" on public.perspective_comment_reports;
create policy "Moderators update reports"
on public.perspective_comment_reports
for update to authenticated
using ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true')
with check ((select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true');
