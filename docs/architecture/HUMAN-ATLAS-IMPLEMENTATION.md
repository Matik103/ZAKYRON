# Human Atlas — implementation and operations

## Product contract

The Human Atlas is a public geographic view of humanity, not a public directory of people. It separates:
- external, licensed population estimates and historical demographic series;
- private ZAKYRON archive records and event evidence;
- approved, privacy-protected aggregates derived from ZAKYRON events.

Birthplace, place of death, residence, and the place associated with another event are distinct location kinds. Date precision is preserved. Unknown dates and locations remain unknown.

## Current implementation

- Map renderer: MapLibre GL JS, with the globe projection. The homepage and the Human Atlas route both render `LivingAtlasMap`; the homepage passes `compact`. The map waits until its square container has a real size, then keeps the globe projection after style load. The globe frame paints `/earth/zakyron-globe.jpg` as soon as the page HTML and CSS arrive, and that captured MapLibre globe stays under the canvas while the interactive Earth loads or if the map fails. The flat `/earth/zakyron-earth.jpg` image is not stretched into a circle, because that fallback looked like a broken oversized globe. The interactive canvas stays hidden until the globe has painted, so a reload does not leave a blank navy panel. The circular frame clips the map container, and the WebGL canvas itself stays rectangular so regional views do not leave blank patches. The homepage globe keeps its original size and default zoom of 1.25, and the Atlas default zoom is 1.45. A restrained atmospheric rim sits around the globe. The loading poster is captured from that same homepage globe so reload does not jump to a larger Earth. Zoom uses scroll, drag, and the region controls. The globe zoom range is 1 to 5.
- Basemap: graded NASA Blue Marble tiles served from `/earth/tiles/{z}/{x}/{y}.jpg` through zoom 2, with NASA GIBS Blue Marble Next Generation detail tiles from zoom 2 through zoom 8. If the GIBS tiles fail, the local global texture remains the fallback surface. Space and oceans stay deep midnight navy. Raster brightness stays inside MapLibre's 0–1 range so the style can finish loading; a negative brightness value previously blocked the interactive globe and left only the poster. Country outlines are the Natural Earth 1:110m Admin-0 GeoJSON. The style has no glyph source, so cluster counts are communicated by paired gold and teal lights and by the click popup rather than by symbol text.
- Place search: signed-in Mapbox forward geocoding through `/api/places/search`, which proxies the Supabase `place-search` function. The function reads `MAPBOX_ACCESS_TOKEN` from Supabase secrets. If Mapbox fails, the same function falls back to `GEOAPIFY_API_KEY` when that secret is present. `IPINFO_TOKEN` is stored as a Supabase secret, but IPinfo geolocates an IP address and cannot suggest a typed place name, so it is not used for archive place search. Provider keys are never sent to the browser.
- Private event geography: PostGIS geography plus separately stored latitude/longitude and precision fields on private `life_events`.
- Public event layer: `public_atlas_aggregates`, which contains only one-degree grid cells, calendar year, event type, count, source, methodology, and publication time.
- Event-light visual language: approved birth aggregates use luminous warm gold `#FFC85F`; verified death aggregates use luminous emerald-teal `#38E6B2`. Each published cell is a small crisp light with a soft bloom and a pale edge. Birth blooms breathe on a 4.2-second paint-property cycle. Death lights pulse more slowly on a 5.6-second cycle and stay visible for as long as the published aggregate exists; the pulse does not imply that a record disappeared. Both animations run only when the browser does not request reduced motion. The animation frame is cancelled on unmount, style reload, and when reduced motion is turned on. Radius and blur are zoom-capped so a high count cannot become a large blob. Legend labels read “New life / births” and “Verified deaths”, and the copy states that lights represent protected geographic aggregates, never individual people.
- Aggregate data flow: `public_atlas_aggregates` (public read, minimum count 10, one-degree cells) is selected by `/api/atlas/aggregates` and converted in the browser to a GeoJSON `FeatureCollection` of points. The public schema is `event_type`, `period_year`, `event_count`, `center_lat`, `center_lon`, plus coarse cell metadata. The map source is `zakyron-atlas-aggregates`. Realtime listens only to `public.public_atlas_aggregates`, and a 60-second refresh is the fallback. Updates call `setData` on that source. A failed or malformed response keeps the previous cells and marks the connection unavailable. Unpublished or malformed rows are dropped. An empty published list stays empty; the interface does not add sample lights. World Bank country series stay in the separate reference panel and are never drawn as archive events.
- Clusters: the same GeoJSON source uses MapLibre's native clustering (`cluster`, `clusterRadius` 46, `clusterMaxZoom` 3, `clusterMinPoints` 2). Native clustering is used because the public features are already points with event type and count, and `clusterProperties` can sum `birth_count` and `death_count` separately. A second map engine is unnecessary. Separate birth and death sources were not required once mixed clusters keep both sums. `clusterMaxZoom` is an integer because MapLibre rounds it, and the globe only zooms from 1 to 5, so world and continent views cluster and zoom 4–5 shows the underlying cells. Country selection flies to zoom 4.1 so the protected cells become visible. Mixed clusters keep both event types: the gold and teal cores are offset slightly with `circle-translate` so both remain visible, and the popup states both counts. A birth-only cluster is gold and a death-only cluster is teal. An invisible hit circle keeps cluster clicks usable on touch screens. Cluster click calls `getClusterExpansionZoom` and eases to that zoom. The year and the birth/death toggles filter the source features before clustering, and the same `lightLayerState` filter and visibility are applied to every glow, core, hit, and cluster layer. The year list contains only years present in the loaded aggregates. A style reload recreates missing sources and layers, reapplies filters, restarts the birth bloom when motion is allowed, and rebinds the same handlers without stacking them.
- External demographic reference: the Atlas page reads saved World Bank World Development Indicators for country-level total population (\`SP.POP.TOTL\`), crude birth rate (\`SP.DYN.CBRT.IN\`), and crude death rate (\`SP.DYN.CDRT.IN\`) from 1990–2025. Results stay in the external-reference panel and are never merged with ZAKYRON archive aggregates.
- The Next.js route only proxies the \`atlas-demographics\` Edge Function. A country request returns stored rows from \`atlas_demographic_observations\` and does not call the World Bank on that request. If saved rows exist and \`fetched_at\` is older than 24 hours, the function refreshes that country in the background. The service-role key remains inside Supabase; public clients cannot read or write these tables directly.
- \`atlas_demographic_sync_state\` also stores the country name, region, and coordinates used by public country search. A search result is a saved World Bank reference, not a ZAKYRON person or archive record. Signed-in city search stays separate.
- A scheduled job refreshes the country list and the three oldest series that are more than 24 hours old. It calls the function with a sync key stored in Vault and in the function environment. The key is not accepted from the public Next.js route, and this document does not contain it.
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

- `MAPBOX_ACCESS_TOKEN`: Supabase function secret for signed-in place-name suggestions. Coordinates saved from those suggestions use Mapbox permanent geocoding and stay private.
- `IPINFO_TOKEN`: Supabase function secret. IPinfo is not a typed place-search provider.
- `GEOAPIFY_API_KEY`: optional Supabase function secret used only when Mapbox cannot return place-name results. Geoapify requires Geoapify/OpenStreetMap attribution.
- `ATLAS_GEOGRAPHY_ENABLED` defaults on and enables private coordinate capture in the timeline. Set it to `false` to close that workflow.
- `ATLAS_DEATH_REPORTING_ENABLED` defaults on and enables the separate third-party report workflow. The self-record timeline still does not expose death reporting. Reviewer accounts are granted out of band with `app_metadata.atlas_reviewer`. Set the variable to `false` to close the workflow.

The globe imagery is the graded Blue Marble already in the repository. No additional map API key is required for the basemap. Signed-in place search uses Mapbox, with Geoapify as the name-search fallback.

## Migrations

Apply in order:
1. `20261214000100_human_atlas_geography.sql`
2. `20261214000200_atlas_event_review.sql`
3. `20261214000300_authorised_death_reports.sql`
4. `20261215000100_atlas_demographic_snapshots.sql`
5. `20261215000200_atlas_demographic_country_catalog.sql`
6. `20261215000300_atlas_demographic_refresh_schedule.sql`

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

- Demographic migrations `20261215000100` and `20261215000200` are applied on Supabase project `knkxdzaglerpytxafmjv`. The earlier Atlas migrations through `20261214000300` were already recorded there. This does not by itself mean a Vercel production deployment is current.
- Mapbox place search requires the `MAPBOX_ACCESS_TOKEN` function secret. Geoapify remains the fallback when its function secret is present.
- The public map will show a real navigable globe and basemap before event data exists; it must say when no verified aggregates are available. Cluster and cell-light screenshots that need published rows can only be taken after real aggregates exist; synthetic fixtures belong in tests, not in the production map.
- The initial ZAKYRON event layer is not a global birth/death census. It shows only approved archive events that meet the privacy threshold.
- The third-party death-report intake and reviewer decision path is implemented in code but must remain disabled until the migrations and reviewer provisioning are complete. A record code is not proof of authority; reviewers must assess the relationship and source evidence before any status change.
- The initial external reference is World Bank World Development Indicators, not a bespoke census or ZAKYRON research dataset. Indicator source notes and license terms must be checked at series level; do not imply all indicators share identical underlying inputs or licensing. The current UI uses country series only and does not colour the map by external values.
- The public 10-event threshold and one-degree grid are an initial conservative control, not a guarantee against re-identification. Privacy review must consider sparse populations, differencing across time, overlapping datasets, and repeated queries before wider release.
- No evidence file upload is implemented. Evidence is currently a source description and optional reference only.
- No production map SLA is implied. The local Blue Marble tiles are static files in this application. NASA GIBS detail tiles are requested from the public GIBS endpoint and fall back to the local texture if they do not load. The Natural Earth country file is loaded from its public GitHub URL.

## External demographic snapshot deployment

Verified on 15 December 2026 against Supabase project `knkxdzaglerpytxafmjv` (ZAKYRON, us-east-2):

- `supabase db push --linked --yes` applied `20261215000100_atlas_demographic_snapshots.sql`. Remote migration history contains that version. Both `atlas_demographic_observations` and `atlas_demographic_sync_state` exist, with the primary keys, country/year index, indicator and year checks, row level security, and no policies.
- Grants are limited to `postgres` and `service_role`. A rolled-back role check denied `anon` and `authenticated` select/insert. A direct REST read with the public anon key returned 401 and no rows.
- `supabase functions deploy atlas-demographics --project-ref knkxdzaglerpytxafmjv` deployed the function. `verify_jwt` remains false because the route is public country data. The function reads `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from the Supabase runtime. `public-config` reported the privileged database path ready. The service-role key was not printed, committed, or present in the browser response.
- The function accepts only `SP.POP.TOTL`, `SP.DYN.CBRT.IN`, and `SP.DYN.CDRT.IN`. A caller-supplied `indicator` parameter is ignored. Country codes must be three letters. Missing, short, long, `-99`, and injected values return 400. POST returns 405.
- Andorra's first response stored 106 observations and `cachedInDatabase: true`. The immediate second request returned the same `retrievedAt`. Andorra's 2024 and 2025 population values matched a direct World Bank request. Two simultaneous Iceland requests both returned 200 and the table contains 106 Iceland rows, with no duplicate primary keys. A later successful write wins an in-flight conflict; requests do not delete another country's rows.
- A country code with no stored rows returns an empty series and the note that no stored World Bank reference is available. The request does not call the World Bank and does not invent values. Background refresh runs only when stored observations already exist and the sync row is older than 24 hours. The refresh upsert does not clear `country_name`.
- The within-24-hour cache was observed. The refresh clock was not backdated in the shared database. A successful provider response advances `fetched_at`. A non-series provider response does not.
- Each indicator is requested as one page of up to 500 observations for 1990–2025. If the provider reports more than one page, the function rejects the response instead of storing a partial series. Null observations are omitted and are not interpolated.
- The Atlas page for Germany showed all three indicators with units and World Development Indicators as the source, labeled the response as the external-data cache, and kept ZAKYRON aggregate cells at zero. Population's latest shared comparison year was 2025; the crude rates used 2024.

Reproduce with the linked CLI, without printing secrets:

```bash
supabase migration list --linked
supabase db query --linked "select relname, relrowsecurity from pg_class where relname like 'atlas_demographic%';"
curl -sS "https://knkxdzaglerpytxafmjv.supabase.co/functions/v1/atlas-demographics?country=AND"
```

Use the anon key from `public-config` only as the `apikey` header. Do not copy the service-role key into Vercel. `supabase db push --linked --yes` applied `20261215000200_atlas_demographic_country_catalog.sql` and `20261215000300_atlas_demographic_refresh_schedule.sql`. Remote migration history contains both versions. `atlas_demographic_sync_state` has `country_name`, `region_name`, `latitude`, and `longitude`. After the loader finished, the linked database held 217 named countries and 23,002 observations, with observations for every one of those countries. A search for Poland returned Poland. `pg_cron` calls the function every 10 minutes to refresh the country list and up to three series older than 24 hours. The sync key is in Vault and the function environment, not in this repository. The Next.js route no longer calls `api.worldbank.org`.

## External demographic reference methodology

- Provider: World Bank Indicators API v2, World Development Indicators source (source ID 2).
- Series: population total (SP.POP.TOTL); crude birth rate (SP.DYN.CBRT.IN); crude death rate (SP.DYN.CDRT.IN).
- Coverage requested by the application: 1990–2025. Actual coverage and the latest observation vary by country and indicator.
- Crude rates are per 1,000 people and are not adjusted for population age structure. They must not be compared as if they were individual event counts or age-standardised mortality measures.
- The API's indicator metadata identifies the underlying source organisations and limitations. For example, the crude birth-rate series may draw on UN Population Prospects and national statistical offices; some countries' observations may be estimates or provisional.
- Attribution: World Bank, World Development Indicators. Check each series' license and source metadata before redistribution beyond this presentation.

## Source documentation

- MapLibre GL JS globe projection: https://maplibre.org/maplibre-gl-js/docs/examples/display-a-globe-with-a-vector-map/
- Mapbox geocoding: https://docs.mapbox.com/api/search/geocoding/
- Geoapify geocoding: https://apidocs.geoapify.com/docs/geocoding/
- Geoapify pricing: https://www.geoapify.com/pricing/
- Natural Earth: https://www.naturalearthdata.com/
