# Cursor execution task — Human Atlas visual repair and Supabase completion

**Execute this task in the existing local ZAKYRON workspace. Do not return another plan.** The founder has authorised Cursor to finish the connected Supabase work using the already-configured local environment. Read `AGENTS.md` and `docs/architecture/CURSOR-HANDOFF.md` first.

## 1. Repair the blank Human Atlas hero panel

The live homepage screenshot (14 December 2026) shows the right-hand hero panel as a completely empty, near-black rectangle. It has a border and caption, but no visible globe, map, loading state, or error state. This is not an acceptable finished hero.

Inspect and run the app locally. Reproduce the failure and inspect browser console/network errors. Focus on:
- `apps/web/components/living-atlas-map.tsx`
- `apps/web/app/page.tsx`
- `apps/web/app/globals.css`
- CSP/security headers and any external-resource restrictions
- the MapLibre JS/CSS CDN requests and OpenFreeMap style/tile requests
- the map's container dimensions and MapLibre initialization lifecycle.

### Important configuration facts
- The current basemap is OpenFreeMap's public style endpoint: `https://tiles.openfreemap.org/styles/dark`.
- The MapLibre JS and CSS are loaded from the pinned unpkg URL for version 5.6.2.
- **The current OpenFreeMap setup does not require a user API key.** Do not invent a token or add an unnecessary paid map dependency just to hide the rendering bug.
- Geoapify is separate: `GEOAPIFY_API_KEY` is needed for server-side place search/geocoding, not for the basemap/globe itself.
- Supabase public browser configuration comes from `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`; these are publishable credentials, not service-role secrets.

### Required visual result
- The hero must show an actual, visually compelling globe/map on first successful load, not a blank square/rectangle.
- Keep the established ZAKYRON navy, ivory, gold, and restrained teal visual language.
- On desktop, use a deliberate globe composition with enough breathing room; avoid a generic empty bordered box. On mobile, preserve a sensible responsive aspect ratio and avoid overflow.
- Add visible loading and failure states. If MapLibre, the style, CDN, or tiles fail, show a designed fallback globe using the existing local/CSS assets or a suitable project-owned image; never leave a blank dark panel.
- The compact homepage version should remain uncluttered: no data controls or technical status clutter, but a small honest caption is fine.
- On the full Atlas page, keep attribution, data-source/methodology disclosure, and honest empty-data messaging.
- Do not fabricate event points, population statistics, or global birth/death coverage. The initial ZAKYRON event layer may legitimately have no data until real reviewed records exist.
- Ensure the map is initialized only after its container has a non-zero size. Handle style-load errors and script-load errors. Clean up map instances and listeners correctly. Avoid race conditions between map creation, style loading, aggregate fetch, and component unmount.
- Verify globe projection and interactions work, including resize, zoom, and drag. Confirm that aggregate layers appear once approved aggregate rows exist.
- If the public tile service is unreliable or disallows the needed usage, use a reliable alternative only after checking its actual terms, key requirements, attribution, and cost. Do not commit secret tokens.

## 2. Finish the Supabase Human Atlas database work

The repository contains these forward-only migrations, in order:
1. `supabase/migrations/20261214000100_human_atlas_geography.sql`
2. `supabase/migrations/20261214000200_atlas_event_review.sql`
3. `supabase/migrations/20261214000300_authorised_death_reports.sql`

They are committed but **must not be assumed applied**. Use the existing local Supabase CLI/environment and inspect the real remote project before any write.

### Mandatory safety sequence
1. Inspect `.env.local`, Supabase CLI status/link, project ref, and migration history without printing or exposing secret values.
2. Confirm the linked project is the intended ZAKYRON production project. If project identity cannot be established unambiguously, stop database writes and report the exact mismatch.
3. Inspect the remote schema, migration history, existing enum definitions, tables, triggers, RLS policies, grants, PostGIS extension/schema, and Realtime publication. Compare them with all three migration files and earlier foundation migrations. Do not assume CI validates SQL; it does not.
4. Confirm a recent recoverable backup/PITR state before applying production migrations. Do not reset the database, use `db reset`, or force-push.
5. Validate migrations against a local/test database first if the existing setup supports it. Fix actual SQL errors and schema conflicts with new forward-only migrations; do not rewrite migrations that may already have been applied remotely.
6. Apply missing migrations in order only after the project identity and backup checks pass. Reconcile migration history with actual schema; do not blindly mark migrations applied.
7. Verify remote schema and migration history after applying. Run safe SQL/RLS checks and real authenticated workflows.

### Required database verification
- Anonymous users cannot read private `life_events`, `evidence_items`, death reports, or reviewer audit data.
- An authenticated owner can create/read their own allowed event and evidence metadata, but cannot access another user's rows.
- A normal authenticated user cannot grant themselves reviewer claims or alter verification, reviewer, ownership, record-code, or life-status fields.
- Only a server-authorised reviewer can read the review queue and call review RPCs.
- Verification requires the evidence and reasoned review note required by the migration.
- Third-party death reports remain private; unknown/ineligible record-code lookups return the same generic response to avoid enumeration.
- Rate limits are enforced server-side and cannot be bypassed by parallel requests.
- A third-party report does not change life status unless an authorised reviewer verifies it.
- Public aggregate reads expose only coarse aggregate rows. They never expose names, record IDs, exact coordinates, or individual event dates.
- The minimum-cell suppression rule is enforced by the database, not merely the UI.
- Verify that the aggregate refresh path is executable only by the intended privileged role/reviewer.
- Verify Realtime publication for `public_atlas_aggregates` if the client subscription is retained. If publication cannot safely be enabled, the 60-second polling fallback must still work.
- Verify PostGIS extension availability and schema qualification used by the migrations.
- Check duplicate reports, concurrent review attempts, already-deceased records, and idempotent/repeated submissions.

### Feature flags and environment
- Keep `ATLAS_GEOGRAPHY_ENABLED=false` until migration 001 is confirmed applied and coordinate capture is tested end-to-end.
- Keep `ATLAS_DEATH_REPORTING_ENABLED=false` until all three migrations are confirmed applied, reviewer accounts are provisioned out of band, and the reviewer/report workflow passes security tests.
- Add `GEOAPIFY_API_KEY` only to the local/Vercel server environment when available. Never put it in a `NEXT_PUBLIC_*` variable or commit it.
- Confirm `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` exist in the actual app environment. Never print their values in logs or commit them. Do not expose the service-role key to browser code.
- Do not create fake users, fake life events, fake evidence, or fabricated global statistics in production.

## 3. Test the actual application
- Run lint, unit tests, typecheck, production build, and the repository's migration/SQL checks.
- Test homepage globe at desktop and mobile viewport sizes.
- Test the full Atlas page with no aggregate rows and with a safe test aggregate in a non-production test database.
- Test map behavior when the CDN is blocked, style request fails, Supabase is unavailable, and there are no published aggregates.
- Test place search with Geoapify configured and without the key; show a useful graceful state when absent.
- Test owner and reviewer flows against a test database with at least two separate user identities.
- Verify RLS using actual database requests, not only UI hiding or mocked unit tests.
- Fix failures and rerun all relevant checks.

## 4. Commit and report
- Preserve unrelated founder work; do not reset or force-push.
- Commit coherent changes and push to `main` after checks pass.
- Report exact commit SHA, migration names actually applied, verified Supabase project reference (not secrets), backup evidence, test results, and any deployment status.
- If a required key is absent, name exactly which feature needs it and keep unrelated features working.
- If a database write is blocked by a concrete safety or permission issue, do not bypass it. Finish all independent visual/code work and report the exact command and error.

**Priority:** First fix the invisible globe and make the hero resilient. Then complete and verify Supabase. Keep third-party death reporting disabled until every database and reviewer gate is genuinely satisfied.
