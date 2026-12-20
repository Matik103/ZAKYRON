# Private archive media

This document describes the private media path on `feature/archive-media-mobile-form-resilience-v2`. It does not authorise a production migration or a production deploy.

## Local disposable setup

Use a disposable local Supabase stack. Do not apply these migrations to the production project `knkxdzaglerpytxafmjv` as part of this work.

Required tools: Docker, the Supabase CLI, and Node.js. `psql` is used when installed; otherwise the script runs SQL through the local database container.

```bash
colima start   # or another Docker runtime
supabase start
./scripts/test-archive-media-local.sh
```

If the default local ports are already taken, start a disposable workdir on unused ports and set `SUPABASE_WORKDIR` to that directory. The verification script never uses the linked production project.

The script resets the local database, applies every repository migration, runs the RLS suite, re-applies migrations, and exercises the Storage API. It refuses to run if the local status output names the production project.

Manual equivalent:

1. `supabase start`
2. `supabase db reset --yes`
3. Confirm Storage is running: `supabase status`
4. Apply repository migrations in timestamp order, including:
   - `20261212000100_zakyron_foundation.sql` creates the private `human-archive-private` bucket.
   - `20261219000800_archive_media_attachments.sql` creates attachment metadata and owner policies.
   - `20261219000900_archive_media_storage_lifecycle.sql` reasserts the private bucket, MIME allowlist, 50 MB limit, checksum/content-check columns, overwrite denial, and parent-deletion cleanup.
5. `psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/archive_media_security.sql`
6. `node supabase/tests/archive_media_storage_api.mjs`
7. Point the web app at the disposable API URL and anon key only. Never put the service-role key in the browser.
8. With the local app running, `node scripts/test-archive-media-browser.mjs` checks mobile viewport resizing, 16px controls, and native field-state preservation.

Required public environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

No dashboard step is required to create the bucket. Both the foundation migration and the lifecycle migration insert `human-archive-private` as a private bucket.

## Bucket and authorisation

- Bucket `human-archive-private` is private.
- Per-object limit: 50 MB.
- MIME allowlist: JPEG, PNG, WebP, HEIC, HEIF, MP4, QuickTime, WebM, MP3, MP4 audio, WAV, WebM audio, Ogg, PDF.
- Object keys are `{owner_user_id}/{parent_type}/{uuid}.{ext}`.
- Uploads use a server-issued signed upload URL with `upsert: false`.
- Downloads use 15-minute signed URLs after server-side authorisation.
- Reviewer and moderator access comes only from `app_metadata` claims set out of band. User-editable `user_metadata` is ignored.
- Atlas reviewers can read death-report media and birth/death evidence media only.
- Human Perspectives moderators can read media on eligible public-review contributions only.
- Private human-record, life-event, and correction-request media stays owner-only.
- Overwrite/update of stored objects is denied.

## Lifecycle and retention

- Unattached uploads can be removed by the owner. Attached objects are not deleted by the unattached-cleanup path.
- Abandoned unattached objects older than 24 hours can be cleaned by `cleanup_abandoned_archive_media`.
- If a parent form fails after upload, validation rejects the submission, or a death-report code is ineligible, unattached objects are discarded.
- Deleting a parent record, event, evidence item, death report, correction request, or perspective contribution removes its attachment metadata and storage objects.
- Hiding or removing a perspective contribution withdraws its media.
- A submitted archive deletion request does not erase media. `purge_owner_archive_media` is reserved for a completed, reviewed deletion and is granted only to `service_role`.
- Backups and audit history may retain copies until that reviewed process says otherwise.
- Direct SQL deletion of `storage.objects` removes the catalog row. Operators completing a reviewed deletion should also confirm the Storage API no longer serves the object.

## Content checks

Before an attachment row is written, the server reads Storage `info()`, downloads the stored object, and checks size, declared MIME, magic bytes, executable/script signatures, and SHA-256. `scan_status = content_checked` records that those checks passed. A dedicated malware engine is not provisioned in this repository.

## Death-report anti-enumeration

`submit_death_report_with_media` keeps the same eligibility rules as `submit_death_report`. Unknown, inactive, and self-owned record codes return null and do not create a report. The user-facing message stays the same whether or not a report was stored. Unattached uploads are discarded when no report id is returned.
