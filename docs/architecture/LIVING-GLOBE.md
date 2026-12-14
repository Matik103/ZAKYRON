# Living Globe — Event, Data, and Visual Architecture

## Visual foundation

The initial photorealistic Earth surface uses NASA Earth Observatory's Black Marble 2016 global nighttime-light composite (3600 × 1800, 0.1-degree product): https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/. Credit NASA Earth Observatory / Black Marble team. This is a historical satellite imagery baseline showing observed nighttime illumination, not a live ZAKYRON event feed or current population count. The surface texture is a visual geographic foundation; ZAKYRON birth and verified-death overlays must remain a separate, explicitly sourced data layer.

## Purpose
The Living Globe expresses humanity as a continuous story of lives beginning, lives being lived, and lives that have ended. Its visual language must make both arrival and loss visible without turning people into public tracking points.

## Two distinct event streams

### 1. Life begins
A birth event may enter the public aggregate only after it has passed the applicable evidence and review process. A new archive account, a new person record, a profile update, or the discovery of an already-living person is not a birth event.

Visual treatment:
- A warm heritage-gold point of light emerges.
- A restrained pulse expands outward and settles into the living field.
- The event contributes to the living-population aggregate for its supported geographic and temporal resolution.
- It does not expose a person's identity or exact location.

### 2. Life ends
A death report is not a death verification. Only a death event that has passed an authorised verification workflow may affect the verified-death aggregate or change the living/deceased visual state.

Visual treatment:
- The living light transitions; it is not deleted.
- A soft teal-gold remembrance state remains as a visual expression of continuity and historical memory.
- The event contributes to the appropriate death aggregate, using only the geography and period supported by its evidence.
- The public view never reveals the person's identity or exact location.

### 3. Life continues
Living population is a changing aggregate, not a count of public profiles. It must be derived from licensed, methodologically documented population data and appropriately governed ZAKYRON records. The interface distinguishes estimates from verified events.

## Public and private boundaries
- Individual archive identity and event evidence remain private.
- The public globe consumes only a purpose-built aggregate projection.
- Never expose record IDs, account IDs, names, exact coordinates, source documents, or individual timestamps through public globe APIs.
- Public events are grouped into sufficiently broad geographic and temporal cells. Suppress or delay cells whose counts could identify or reveal a person.
- No public one-light-per-person rendering in the Atlas.
- Any future individually identifiable memorial is a separate opt-in product with its own consent, legal, and governance review. It is not part of the public population globe.

## Data classes and provenance
Every aggregate value must carry event or measure type (birth, verified_death, living_population, or another explicitly defined measure); geography and spatial resolution; reference period; source and licence; evidence / verification class; methodology and uncertainty; and last-updated timestamp.

Do not mix estimates, self-reports, unverified reports, and verified events into one unlabeled number. Never interpret missing data as zero.

## Real-time behaviour
Real time applies to the arrival of newly approved ZAKYRON events into the protected aggregation pipeline, not to a claim that ZAKYRON knows every birth or death happening worldwide.
- Trusted server-side workflows write event facts to a restricted internal event ledger.
- A separate aggregation job updates public geographic aggregates after privacy checks.
- The public client subscribes only to the aggregate projection (or receives periodic refreshes where realtime delivery is not appropriate).
- If a source is delayed, the UI shows its actual reference period and last update rather than simulating live activity.
- External population datasets remain source-period estimates; they are not animated as if they were live individual events.

## Initial implementation sequence
1. Preserve the current globe artwork but replace decorative hardcoded dots with a data-driven rendering layer.
2. Define typed aggregate and event contracts. Do not create fake event payloads or sample population figures.
3. Add a restricted event-ingestion path for reviewed birth and verified-death events; never trigger from account creation.
4. Build a privacy-reviewed aggregation process and public read-only endpoint.
5. Connect the globe to the aggregate endpoint and subscribe to safe aggregate changes.
6. Add layer controls and source/methodology details: Living population, Births, Verified deaths, and Historical change.
7. Add accessible text summaries, loading, unavailable, stale-data, and empty states. Respect reduced motion.
8. Add the separately governed memorial layer only after explicit founder approval and its own review.

## Release gates
Do not call the globe live until source datasets and licences are recorded; event verification authority and evidence rules are defined; aggregation resolution and suppression thresholds are reviewed for re-identification risk; public API tests prove no individual-level data can be returned; realtime subscriptions expose only aggregate changes; provenance, reference periods, and last-updated information are visible; and no mock or synthetic values are present in production.