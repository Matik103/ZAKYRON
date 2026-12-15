-- Refresh the saved World Bank country catalog on a schedule.
-- Vault holds the gateway key and the sync key. This file does not.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create index if not exists atlas_demographic_sync_state_fetched_idx
  on public.atlas_demographic_sync_state (fetched_at);

do $unschedule$
begin
  perform cron.unschedule(jobid)
  from cron.job
  where jobname = 'atlas-demographic-refresh';
end
$unschedule$;

select cron.schedule(
  'atlas-demographic-refresh',
  '*/10 * * * *',
  $cron$
  select net.http_get(
    url := 'https://knkxdzaglerpytxafmjv.supabase.co/functions/v1/atlas-demographics?sync=due',
    headers := jsonb_build_object(
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'atlas_demographic_anon_key'),
      'x-atlas-sync-key', (select decrypted_secret from vault.decrypted_secrets where name = 'atlas_demographic_sync_key')
    ),
    timeout_milliseconds := 120000
  );
  $cron$
);
