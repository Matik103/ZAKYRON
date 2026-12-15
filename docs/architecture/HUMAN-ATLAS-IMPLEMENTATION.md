# Human Atlas — implementation and operations

## Product contract

The Human Atlas is a public geographic view of humanity, not a public directory of people. It separates:
- external, licensed population estimates and historical demographic series;
- private ZAKYRON archive records and event evidence;
- approved, privacy-protected aggregates derived from ZAKYRON events.

Birthplace, place of death, residence, and the place associated with another event are distinct location kinds. Date precision is preserved. Unknown dates and locations remain unknown.

## Current implementation

- Map renderer: MapLibre GL JS 5.6.2, loaded from the pinned unpkg distribution. The map uses MapLibre's globe projection.
- Basemap: OpenFreeMap dark vector style with OpenStreetMap attribution.
- Place search: Geoapify forward geocoding through a server-side Next.js route. The API key is never sent to the browser.
- Private event geography: PostGIS geography plus separately stored latitude/longitude and precision fields on private `life_events`.
- Public event layer: `public_atlas_aggregates`, which contains only one-degree grid cells, calendar year, event type, count, source, methodology, and publication time.
- External demographic reference: a separate server-side route queries the World Bank Indicators API (World Development Indicators) for country-level total population (\`SP.POP.TOTL\`), crude birth rate (\`SP.DYN.CBRT.IN\`), and crude death rate (\`SP.DYN.CDRT.IN\`) from 1990–2025. Results are presented only in the external-reference panel and are never merged with ZAKYRON archive aggregates.
- External series are requested through the \`atlas-demographics\` Supabase Edge Function. Once the demographic snapshot migration and function are deployed, the function stores country/indicator/year observations in \`atlas_demographic_observations\` and refresh metadata in \`atlas_demographic_sync_state\`. The service-role key remains inside Supabase; public clients cannot read or write these tables directly.
- Snapshot refresh is country-scoped and no more frequent than once per 24 hours. The Next.js route retains a direct World Bank fallback so the country panel continues to work if the new database cache has not yet been deployed or is temporarily unavailable.
- The external snapshot tables contain only country-level World Bank observations and provenance metadata. They are not joined to private person records or public archive-event aggregates.
- External series are cached for 24 hours with stale-while-revalidate. Missing observations remain missing; the interface does not interpolate gaps. Each indicator's latest available year is shown independently.
- Crude birth/death rates are per 1,000 people and are not age-standardised. They are demographic estimates/rates, not counts of ZAKYRON archive events.

- Public threshold: a cell is published only when at least 10 approved events exist for that event type and year. Individual coordinates, record IDs, names, and exact event dates are never included.
- Updates: the client subscribes to Supabase Realtime changes on the aggregate table and also refreshes every 60 seconds as a fallback.
- Review: accounts require the server-controlled Supabase Auth `app_metadata.atlas_reviewer=true` claim to access `/archive/review` and the review RPC. A user cannot grant this claim to themselves.
- Third-party death reports: an authenticated reporter supplies the subject's shared record code, relationship, date precision, death location, and source description. Record-code lookup returns a generic response to prevent enumeration. Reports are private, limited to 10 attempts per account per 24 hours, and cannot change life status until an Atlas reviewer verifies them.
- Death status: a death report starts as reported/unreviewed. It does not change a person's life status until an authorised reviewer verifies it. Death verification requires at least one submitted evidence item and a reasoned review note.

## Environment configuration

Set these only after the migrations below have been applied to the intended ZAKYRON Supabase project:

- `GEOAPIFY_API_KEY`: server-only Geoapify key for place search. The free plan currently includes 3,000 credits/day and requires Geoapify/OpenStreetMap attribution.
- `ATLAS_GEOGRAPHY_ENABLED` defaults on and enables private coordinate capture in the timeline. Set it to `false` to close that workflow.
- `ATLAS_DEATH_REPORTING_ENABLED` defaults on and enables the separate third-party report workflow. The self-record timeline still does not expose death reporting. Reviewer accounts are granted out of band with `app_metadata.atlas_reviewer`. Set the variable to `false` to close the workflow.

No API key is required for the initial OpenFreeMap basemap. Its public service is best-effort; review its terms and arrange self-hosted or contracted tiles before relying on it for institutional-scale availability.

## Migrations

Apply in order:
1. `20261214000100_human_atlas_geography.sql`
2. `20261214000200_atlas_event_review.sql`
3. `20261214000300_authorised_death_reports.sql`
4. `20261215000100_atlas_demographic_snapshots.sql`

These migrations are forward-only. Before applying to production, verify the Supabase project reference, inspect remote migration history and schema, and confirm a recoverable backup. This repository integration cannot apply or verify a remote Supabase migration.

## Review workflow

1. A private event is submitted by its record owner as self-confirmed/unreviewed.
2. The owner may add source descriptions and citations; file uploads remain disabled.
3. An administrator grants the reviewer claim out of band after identity, training, conflict-of-interest, and governance checks.
4. The reviewer examines the private event and evidence at `/archive/review`, then records `under_review`, `verified`, or `rejected` with a note of at least 20 characters.
5. Verified birth/death events are grouped into coarse one-degree cells by event type and year.
6. Cells with fewer than 10 approved events are suppressed. The public API returns only the aggregate table.
7. The map receives aggregate updates through Supabase Realtime. The source, method, year, and update time remain inspectable in the public view.

## Known limitations and release gates

- The migrations have been committed but are not confirmed applied to the production Supabase project.
- Geoapify place search requires a server-side API key.
- The public map will show a real navigable globe and basemap before event data exists; it must say when no verified aggregates are available.
- The initial ZAKYRON event layer is not a global birth/death census. It shows only approved archive events that meet the privacy threshold.
- The third-party death-report intake and reviewer decision path is implemented in code but must remain disabled until the migrations and reviewer provisioning are complete. A record code is not proof of authority; reviewers must assess the relationship and source evidence before any status change.
- The initial external reference is World Bank World Development Indicators, not a bespoke census or ZAKYRON research dataset. Indicator source notes and license terms must be checked at series level; do not imply all indicators share identical underlying inputs or licensing. The current UI uses country series only and does not colour the map by external values.
- The public 10-event threshold and one-degree grid are an initial conservative control, not a guarantee against re-identification. Privacy review must consider sparse populations, differencing across time, overlapping datasets, and repeated queries before wider release.
- No evidence file upload is implemented. Evidence is currently a source description and optional reference only.
- No production map SLA is implied by the public OpenFreeMap instance.

## External demographic snapshot deployment

1. Apply `20261215000100_atlas_demographic_snapshots.sql` after the existing Atlas migrations.
2. Deploy `supabase/functions/atlas-demographics/index.ts` as the `atlas-demographics` Edge Function.
3. Confirm the function has the standard Supabase `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets available. Do not copy the service-role key into Vercel or expose it to the browser.
4. Open a country profile and confirm the response reports `cachedInDatabase: true`; the interface then identifies the saved snapshot.
5. If the migration or function is unavailable, the Next.js route intentionally falls back to the live World Bank API. A live response is not proof that the database cache is active.

## External demographic reference methodology

- Provider: World Bank Indicators API v2, World Development Indicators source (source ID 2).
- Series: population total (SP.POP.TOTL); crude birth rate (SP.DYN.CBRT.IN); crude death rate (SP.DYN.CDRT.IN).
- Coverage requested by the application: 1990–2025. Actual coverage and the latest observation vary by country and indicator.
- Crude rates are per 1,000 people and are not adjusted for population age structure. They must not be compared as if they were individual event counts or age-standardised mortality measures.
- The API's indicator metadata identifies the underlying source organisations and limitations. For example, the crude birth-rate series may draw on UN Population Prospects and national statistical offices; some countries' observations may be estimates or provisional.
- Attribution: World Bank, World Development Indicators. Check each series' license and source metadata before redistribution beyond this presentation.

## Source documentation

- MapLibre GL JS globe projection: https://maplibre.org/maplibre-gl-js/docs/examples/display-a-globe-with-a-vector-map/
- Geoapify geocoding: https://apidocs.geoapify.com/docs/geocoding/
- Geoapify pricing: https://www.geoapify.com/pricing/
- OpenFreeMap terms: https://openfreemap.org/tos/
