# Legacy & Continuity — implementation and deployment handoff

## Product behavior

The existing /archive/legacy page is the single owner-facing Legacy & Continuity workspace. It now supports:
- Separate legacy_preserve and legacy_remember consent decisions.
- Trusted-recipient designations with name, normalized email and optional relationship.
- Per-recipient release instructions with an explicit allow-list of original archive media and private life events.
- Three release conditions: a future UTC date; independently verified death; or verified death no earlier than a selected UTC date.
- Pause, resume and revoke controls.
- A private delivery status view and a one-use recipient access page at /archive/legacy/access.

A recipient designation is not immediate access, a legal transfer, or a will. Inactivity and third-party reports never establish death. Incapacity/emergency access is deliberately not enabled until ZAKYRON has a separately authorized, independently reviewed legal and operational process.

## Security model

- RLS keeps recipient details, release rules and item allow-lists scoped to the record owner.
- Recipients have no direct database or Storage access.
- The worker is the only actor allowed to enqueue deliveries and mint hashed access tokens.
- Plaintext tokens are generated only in memory, hashed before persistence, delivered once by email, expire after 14 days, and are redeemed once.
- Private media remains in the human-archive-private bucket. The access function returns signed URLs that expire after 10 minutes.
- At queue time and immediately before sending, the worker checks current remembrance consent, recipient/rule status and trigger conditions. At redemption, the database rechecks all relevant conditions again.
- Revoking a recipient or rule, or withdrawing remembrance consent, prevents an unredeemed link from opening.
- Never add a service-role key, Resend key, worker secret or CRON secret to source control.

## Required deployment configuration

The Supabase Edge Function legacy-continuity requires:
- SUPABASE_URL (provided by Supabase Edge Runtime)
- SUPABASE_SERVICE_ROLE_KEY (provided by Supabase Edge Runtime)
- LEGACY_RELEASE_WORKER_SECRET (generate a high-entropy random secret)
- RESEND_API_KEY
- LEGACY_FROM_EMAIL (must be a verified sender/domain in Resend)
- APP_BASE_URL=https://zakyron.org

The release worker is invoked by Supabase Cron, not Vercel Cron. Hobby Vercel accounts reject an hourly Cron expression, and the Free Supabase plan includes Cron plus 500,000 Edge Function invocations a month. The job `legacy-continuity-release` runs at minute 17 of every hour, which is 24 worker calls a day.

Vault must hold these names before the job can call the function:
- `legacy_release_project_url` = `https://knkxdzaglerpytxafmjv.supabase.co`
- `legacy_release_gateway_key` = the project secret/service gateway key used on the `apikey` header
- `legacy_release_worker_secret` = the same value as Edge Function secret `LEGACY_RELEASE_WORKER_SECRET`

The scheduled SQL reads those vault names and does not embed the values. If any name is missing, the hourly run does nothing. Keep `/api/cron/legacy-release` as an authenticated manual trigger only; do not add a Vercel Cron schedule for it.

A Free Supabase project can pause after a week of low activity. While paused, this Cron job does not run. Resume the project to restore the hourly worker.

## Deployment order

1. Confirm the intended Supabase project is knkxdzaglerpytxafmjv, verify its migration history and a restorable backup.
2. Apply 20261227000100_legacy_continuity_release.sql, 20261227000200_legacy_continuity_hardening.sql, 20261227000300_legacy_latest_consent.sql, 20261227000400_consent_decided_at_clock.sql and 20261227000500_legacy_release_schedule.sql to that project only after review.
3. Deploy the legacy-continuity Edge Function with JWT verification disabled as configured in supabase/config.toml. Recipient redemption is POST-only and requires a random, single-use token. Worker POST requires the worker secret. A GET request must not redeem the token.
4. Configure the Edge Function secrets and verified Resend sender.
5. Store the three vault secrets above, confirm `legacy-continuity-release` is active on the linked project, and verify the Cron Job is not declared in Vercel.
6. Test the worker with no eligible records first. Confirm it returns zero deliveries and sends no email.
7. In a non-production test account, test scheduled-date delivery, verified-death delivery, combined death-and-date delivery, withdrawn consent, revoked recipient, paused/revoked rules, invalid/expired/reused token, signed URL expiry, and email failure/retry.
8. Run SQL RLS tests, TypeScript, lint, unit tests, production build, and mobile/desktop visual review before merging.

## Known operational gate

The application code and scheduler entry points are committed, but actual automated email delivery is not live until the migration, Edge Function, verified sender and Vercel environment variables are configured in the correct projects. Do not claim the service is operational before those checks pass.
