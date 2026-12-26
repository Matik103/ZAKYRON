-- Schedule Legacy & Continuity through Supabase Cron instead of Vercel Cron.
-- Hobby Vercel projects reject an hourly schedule. This job runs once an hour,
-- which stays well inside the Free plan Edge Function invocation quota.
-- Vault holds the project URL, gateway key, and worker secret. This file does not.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

do $unschedule$
begin
  perform cron.unschedule(jobid)
  from cron.job
  where jobname = 'legacy-continuity-release';
end
$unschedule$;

select cron.schedule(
  'legacy-continuity-release',
  '17 * * * *',
  $cron$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'legacy_release_project_url')
      || '/functions/v1/legacy-continuity',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'legacy_release_gateway_key'),
      'x-legacy-worker-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'legacy_release_worker_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 140000
  )
  where exists (select 1 from vault.decrypted_secrets where name = 'legacy_release_project_url')
    and exists (select 1 from vault.decrypted_secrets where name = 'legacy_release_gateway_key')
    and exists (select 1 from vault.decrypted_secrets where name = 'legacy_release_worker_secret');
  $cron$
);
