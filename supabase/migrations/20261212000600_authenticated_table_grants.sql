-- RLS policies do not grant table privileges. Give signed-in owners only the
-- statements their private archive workflow uses. Anonymous visitors get none.
-- Consent and corrections stay append-only. Uploads stay ungranted.

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.human_records to authenticated;
grant select, insert, update, delete on public.life_events to authenticated;
grant select, insert on public.consent_grants to authenticated;
grant select, insert on public.correction_requests to authenticated;

revoke all on public.profiles from anon;
revoke all on public.human_records from anon;
revoke all on public.life_events from anon;
revoke all on public.consent_grants from anon;
revoke all on public.correction_requests from anon;
revoke all on public.archive_items from anon, authenticated;
revoke all on public.evidence_items from anon, authenticated;
revoke all on public.record_relationships from anon, authenticated;
revoke all on public.research_access_requests from anon, authenticated;
