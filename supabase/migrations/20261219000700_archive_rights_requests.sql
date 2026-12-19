-- Owner export and deletion requests. A request is recorded for review.
-- It does not erase backups, audit history, or another person's record.

create table if not exists public.archive_rights_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_type text not null check (request_type in ('deletion')),
  status text not null default 'submitted'
    check (status in ('submitted', 'under_review', 'completed', 'declined', 'withdrawn')),
  note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  constraint archive_rights_note_length check (note is null or char_length(note) between 1 and 2000)
);

create index if not exists archive_rights_requests_user_idx
  on public.archive_rights_requests (user_id, created_at desc);

create unique index if not exists archive_rights_one_open_deletion_idx
  on public.archive_rights_requests (user_id)
  where request_type = 'deletion' and status in ('submitted', 'under_review');

alter table public.archive_rights_requests enable row level security;

drop policy if exists "owner reads own rights requests" on public.archive_rights_requests;
create policy "owner reads own rights requests" on public.archive_rights_requests
for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "owner submits own rights requests" on public.archive_rights_requests;
create policy "owner submits own rights requests" on public.archive_rights_requests
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and request_type = 'deletion'
  and status = 'submitted'
  and resolved_at is null
);

revoke all on public.archive_rights_requests from anon, authenticated;
grant select, insert on public.archive_rights_requests to authenticated;
grant select, update on public.archive_rights_requests to service_role;
