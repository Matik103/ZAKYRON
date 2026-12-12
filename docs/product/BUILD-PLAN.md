# ZAKYRON Build Plan

**Status:** Execution plan for a founder-led build. Phases are proposed work, not a promise of dates, partnerships, or production launch.  
**Specification:** [PRD.md](PRD.md)  
**Branch:** `main` is the integration branch. Do the work on a short-lived branch and merge to `main`.

This plan is the order of building. Do not skip a gate because a later phase is more interesting.

## Rules for every implementation session

1. Read the PRD section for the phase before writing code.
2. Implement only the current phase. Leave later phases as documented absences, not half-built features.
3. Do not invent a legal, medical, or scientific rule to fill a gap. Stop and record the gap in `docs/architecture/DECISIONS.md`.
4. Do not commit secrets, private keys, personal records, or real health data.
5. Do not provision paid services or deploy production without an explicit founder request.
6. Do not describe an AI output as a person's consciousness or continued life.
7. Public visualisations stay aggregated. Individual identity stays in a separate permission boundary.
8. A phase is finished only when its acceptance checks pass.

## Current baseline

The repository contains foundation documents, this specification, empty application directories, and repository hygiene checks. There is no application dependency tree yet.

Completed: documentation foundation on `main`.  
Next: Phase 0. Do not start Phase 1 until Phase 0 acceptance passes.

## Dependency order

```text
Phase 0  Design, threat model, domain map
   ↓
Phase 1  Public site, auth, basic private record
   ↓
Phase 2  Timeline, media, consent
   ↓
Phase 3  Public atlas from reviewed aggregate sources
   ↓
Phase 4  Research views and mortality observatory
   ↓
Phase 5  Mobile and offline drafts
   ↓
Phase 6  Institutional submission and verification
   ↓
Phase 7  Digital legacy
   ↓
Phase 8  Formal governance, partnerships, further languages
```

Phase 3 may start after Phase 0 if it uses only public aggregate files and no accounts. It must not start before the dataset-licence gate. Phases 6, 7, and 8 do not start early.

---

## Phase 0 — Design and engineering baseline

**Goal:** Choose a visual system and write the security and data boundaries that later code must follow.  
**Depends on:** This PRD.  
**Requirements:** BR-01, BR-05, SEC-01, SEC-03, REL-01.

### In scope

- Three distinct visual directions, shown to the founder before any interface implementation.
- After one direction is selected: design tokens, type, colour, and core components in `packages/ui`.
- A threat model and a data-flow map under `docs/security/`.
- A domain map that names Identity Core, Personal Vault, Health Data, Research Data, Consent Registry, and Audit Ledger.
- Workspace scaffolding only after the visual direction is selected: package manager, TypeScript, lint, and empty app shells. No product features inside the shells.
- Extend hygiene checks to the new required docs.

### Out of scope

Accounts, database tables for people, atlas data, health fields, legacy, and any deployment.

### Tasks

1. Produce three visual directions. One may develop the supplied emblem and the palette in the PRD. The other two must be genuinely different, not recolours of the same layout. Wait for a founder choice.
2. Record the choice as a decision in `docs/architecture/DECISIONS.md`.
3. Add `docs/security/THREAT-MODEL.md` and `docs/security/DATA-FLOW.md`. Include account takeover, abusive family access, re-identification, backup exposure, and coercive access. Mark unknown legal duties as open.
4. Add `docs/architecture/DATA-DOMAINS.md` with the six domains and a statement of who may read each one.
5. Scaffold the workspace. Prefer one package manager. Do not add Kafka, Kubernetes, or extra services.
6. Put tokens in `packages/ui`. Public pages and app shells may render a placeholder name and the selected mark. They collect nothing.

### Acceptance

- A written founder choice of one visual direction exists in the decision register.
- Threat model, data-flow map, and domain map exist and name their open questions.
- `npm` or the chosen package manager installs, and the hygiene workflow passes.
- The git tree contains no `.env` secrets and no sample people.
- No production project has been created on Vercel or Supabase unless the founder separately approved it.

### Stop

Stop if the three directions have not been reviewed. Do not implement the website "temporarily" in an unselected style.

---

## Phase 1 — Public site, authentication, basic record

**Goal:** Explain the institution and let one person create a private provisional record.  
**Depends on:** Phase 0.  
**Requirements:** ID-01, ID-04, ID-05, ID-06, CN-02, WEB pages, SEC-02.

### In scope

- The public pages listed in the PRD, in English, with the approved visual system.
- Sign-in and account recovery with a second factor available.
- Create a basic record: display name or a chosen label, optional approximate birth information, evidence class `provisional`, private by default.
- Show the internal identifier and the evidence class.
- Explain what ZAKYRON does and does not do before the record is saved.
- Empty, loading, error, and success states for these flows.

### Out of scope

Government ID upload, biometrics, health, family sharing, death status, atlas statistics, researcher login, and digital legacy.

### Tasks

1. Build the public information architecture in `apps/web`.
2. Add Supabase only when the founder approves creating the project. Until then, keep the data access behind a typed interface and test with local fixtures that are obviously fake and non-identifying.
3. Add migrations for account linkage and a minimal identity-core record. Identifier is random and non-semantic.
4. Add RLS so a user can read and update only their own basic record. Add a negative test that another user cannot.
5. Add the privacy explanation page from the proposed principles. Label it as a product explanation, not a finished privacy notice, until counsel reviews it.

### Acceptance

- A visitor can read the mission without creating an account.
- A test user can create a provisional record without a government ID.
- The record is not publicly searchable.
- Cross-user access tests fail closed.
- Copy avoids the prohibited phrases in the PRD.
- The service-role key is not in the client bundle.

### Stop

Stop before inviting real people if the threat model actions for account recovery and RLS are still open.

---

## Phase 2 — Timeline, archive, and consent

**Goal:** Let a person add life events and files, and choose an audience.  
**Depends on:** Phase 1.  
**Requirements:** CN-01, CN-03, personal-archive journey.

### In scope

- Life events with exact or approximate dates.
- Stories and media uploads to private storage.
- Separate consent records for archive, family access, health, research, media, and legacy. Legacy stays off and explained.
- Correction, export request, and deletion request. The deletion screen explains that backups and legal retention are not yet fully specified.
- Audit events for reads and writes of archive items, without copying file contents into logs.

### Out of scope

Health forms, AI summarisation of a life, public profiles, and posthumous access.

### Acceptance

- Default audience is private.
- A single checkbox cannot grant every consent.
- Export contains only the requesting user's data.
- A deletion request is recorded even if full erasure is not yet technically proven. The UI says so.
- Upload tests reject an unauthenticated caller.

---

## Phase 3 — Human Atlas

**Goal:** Show an honest public map from reviewed aggregate sources.  
**Depends on:** Phase 0, and the dataset-licence gate. Phase 1 accounts are not required.  
**Requirements:** ATL-01, ATL-02, ATL-03, SCI-01, SCI-02.

### In scope

- Globe or map with living-population, births, and deaths only where a source supports them.
- Region drill-down at the resolution the source actually has.
- Timeline only across years the source covers.
- Methodology page for each layer.
- Explicit empty states where a country or year has no data.

### Out of scope

Individual lights, personal locations, cause of death, preventable-death classes, and the Human Survival Index.

### Acceptance

- Every visible number has source, period, geography, method, and limitations on screen.
- No interaction reveals a person.
- A missing cell is shown as missing, not as zero, unless the source defines it as zero.
- Licence notes for each dataset are in the repository.

### Stop

Stop if a dataset's licence or method is unclear. Do not scrape a substitute.

---

## Phase 4 — Mortality observatory and research access

**Goal:** Add sourced mortality views and a reviewed research login.  
**Depends on:** Phase 3, plus the epidemiology and research-ethics gates for any layer that needs them.  
**Requirements:** SCI-01, SCI-02, SCI-03, SCI-04.

### In scope

- Cause and preventable-mortality layers only when a published method is cited.
- Life expectancy only with its method.
- Researcher application, manual approval, scoped data, and export logging.
- Inequality views that compare documented populations without ranking human worth.

### Out of scope

A composite Human Survival Index, predictive policing style scoring, and any researcher path into the personal vault.

### Acceptance

- Charts that lack a method do not render a number.
- A research export cannot include vault or health rows.
- Approval denied is the default if no review decision exists.

---

## Phase 5 — Mobile and offline

**Goal:** A purpose-built Expo app for the archive flows in Phases 1 and 2.  
**Depends on:** Phase 2. Offline storage of sensitive content also depends on the on-device encryption decision.  
**Requirements:** mobile section of the PRD.

### In scope

- Home, Record, Timeline, Archive, Settings.
- Camera and microphone only after a specific prompt.
- Drafts held on device and synced later.
- The same consent and privacy rules as the web app.

### Out of scope

A reduced copy of the research dashboards, and legacy capture.

### Acceptance

- The five destinations are usable at a phone width.
- An offline draft does not upload until the person is authenticated.
- If on-device encryption is still undecided, offline mode stores only non-sensitive drafts, or does not store personal content.

---

## Phase 6 — Institutional registration and verification

**Goal:** Let an authorised institution submit evidence without becoming the owner of the record.  
**Depends on:** Phases 1 and 2, plus counsel review of authority, children, and death verification.  
**Requirements:** ID-02c, ID-02d, LS-01, LS-02, LS-03.

### In scope

- Institution accounts separate from personal accounts.
- Submissions that always carry source and evidence class.
- Review queue for death reports. Living status does not change on submission.
- Duplicate and dispute handling that does not silently delete records.
- Community submissions stored as provisional evidence.

### Out of scope

Automatic legal identity, biometric deduplication, and bulk public release of submissions.

### Acceptance

- A death report leaves the person `Living` until a verified decision.
- An institutional user cannot read the personal vault.
- Historical records stay labeled historical.

---

## Phase 7 — Digital legacy

**Goal:** Optional preservation and family remembrance.  
**Depends on:** Phase 2, plus the legacy legal and ethics review.  
**Requirements:** LG-01 through LG-05.

### In scope, first slice

- Preserve and Remember permissions.
- Designated people, selected items, and revocation during life.
- Playback of original recordings and writings.
- Clear labels on anything later generated.

### Out of scope until a second, separate approval

- The Interact permission.
- Voice cloning, likeness animation, or a chat that can answer as the person.

### Acceptance

- Legacy remains off by default.
- Remember does not enable Interact.
- A generated sentence cannot be stored as something the person said.
- Revocation blocks new access. The product states what already-exported copies cannot be recalled.

---

## Phase 8 — Institution beyond the product

**Goal:** Only after the product has demonstrated careful use.  
**Depends on:** Counsel, a governance design, and founder approval. This phase is not a coding milestone.

### In scope

- Legal entity and independent oversight options.
- Written data agreements with any real institution.
- Human-reviewed translations, starting from the consent and identity language.
- Succession, export formats, and vendor exit.

### Out of scope

Announcing partnerships that are not written down. Announcing the name as cleared before the trademark gate.

---

## First session after this plan

Do Phase 0, task 1 only: prepare three visual directions and stop for a founder decision.

Do not scaffold the apps in that same session unless the founder has already chosen a direction in the same conversation.

## Definition of done for a pull request

- The PR names the phase and the requirement IDs it implements.
- Tests cover the permission boundary touched by the change.
- New copy follows the language table in the PRD.
- Docs change if a decision or an open question changed.
- Hygiene checks pass.
- No real personal data is included.
