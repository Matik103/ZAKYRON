# Decision Register

Proposed decisions only. Record context, alternatives, consequences, owner, and review trigger for each material decision.

## ADR-001 — Modular monolith
- **Status:** Proposed
- **Context:** Small founder-led team needs low operational overhead.
- **Decision:** Start with a modular monolith; defer microservices.
- **Consequence:** Simpler operations; requires disciplined module boundaries.
- **Review:** Measured scaling, reliability, isolation, or team needs.

## ADR-002 — PostgreSQL/Supabase candidate
- **Status:** Proposed
- **Context:** Relational integrity and RLS suit the initial domain.
- **Decision:** Evaluate Supabase/PostgreSQL as the initial platform. The local CLI is linked to the existing development project `knkxdzaglerpytxafmjv` (us-east-2, Postgres 17).
- **Consequence:** Independently validate RLS, key management, backups, residency, vendor access, and media security before production. The link does not authorize storing personal data.
- **Review:** DPIA, vendor review, jurisdictional requirements.

## ADR-003 — Separate archive and research domains
- **Status:** Proposed
- **Decision:** Separate personal archive and research access paths; no broad direct researcher access to personal records.
- **Consequence:** Requires explicit transformations and auditability.
- **Review:** Research governance and privacy architecture.

## ADR-004 — Explicit evidence status
- **Status:** Proposed
- **Decision:** Distinguish self-reported, third-party reported, institutionally verified, and research-derived information.
- **Consequence:** Provenance and uncertainty must be first-class in schema and UI.

## ADR-005 — Working name
- **Status:** Proposed, clearance pending
- **Decision:** Use ZAKYRON internally. Do not publicly adopt it until trademark counsel reviews similar marks, including ZYRON, and the domains are confirmed.
- **Consequence:** Documents and early UI may show the working name. Brand registration and public launch wait.
- **Review:** Trademark opinion and registrar confirmation. Detail is in the PRD naming section.

## ADR-006 — Living Globe: beginnings, continuity, and remembrance
- **Status:** Selected product direction; implementation and release gates remain open
- **Context:** The founder wants the globe to express both the beginning of life and the ending of life, while preserving the original privacy boundary.
- **Decision:** The public globe shows anonymous, privacy-protected aggregates. Approved birth events create a warm gold emergence pulse. Authoritatively verified death events transition the corresponding aggregate representation into a persistent remembrance state; lights are never deleted as if the life had no history. Living population, births, and verified deaths remain distinguishable measures. A new archive account or a record for an already-living person is not a birth.
- **Consequence:** No public one-light-per-person rendering. Individual identity and evidence remain private. Public event effects pass through a restricted event ledger and a privacy-reviewed aggregate projection. Any identifiable memorial is a separate, explicit opt-in experience with separate legal, consent, and governance review.
- **Review:** Before public release, approve evidence authority, geographic/time aggregation, suppression thresholds, dataset licences, provenance, and API isolation. See [LIVING-GLOBE.md](LIVING-GLOBE.md).

## ADR-007 — Provisional records without government ID
- **Status:** Proposed
- **Decision:** A person may have a provisional record without a government document. Evidence class is visible. ZAKYRON does not decide legal identity.
- **Consequence:** Duplicate and abuse controls are required before this is offered to the public.
- **Review:** Counsel in each launch jurisdiction.

## ADR-008 — Separated layers
- **Status:** Proposed
- **Decision:** Atlas, personal archive, scientific intelligence, and digital legacy use separate permissions. Health data and legacy media are not readable through research or public APIs.
- **Consequence:** More schema and policy work up front. Fewer accidental disclosures.
- **Review:** Threat model and RLS tests at each phase that adds a domain.

## ADR-009 — Build order
- **Status:** Proposed
- **Decision:** Follow `docs/product/BUILD-PLAN.md`. Do not start with universal registration or AI legacy interaction.
- **Consequence:** The first usable product is a public explanation plus a private basic record, then a sourced aggregate atlas.
- **Review:** Founder may reorder only by recording the change here.

## ADR-010 — Visual system for the first interface
- **Status:** Selected for the design preview
- **Context:** Three directions were shown: Seal, Observatory, and Ledger. Those comparison screens were not stored as image files. The founder then specified Midnight Navy `#101F32`, Archive Ivory `#F5F1E8`, Heritage Gold `#D5B77A`, Living Teal `#4B9B91`, Manrope, Inter, and IBM Plex Sans.
- **Decision:** Build the first interface in that palette and type, using the working emblem. This matches the Seal direction in the product requirements.
- **Consequence:** Observatory and Ledger are not the public layout. Research pages may still use a reading layout, in these colours.
- **Review:** A later brand review, or trademark clearance, can change the mark. Do not treat the emblem as a registered trademark.

## ADR-011 — Preview application, not a live service
- **Status:** Proposed
- **Decision:** The first web interface lives in `apps/web` as one Next.js app. Research is a route, not a separate running service. The Supabase CLI is linked to the remote development project. Vercel does not store Supabase credentials. The app calls the `public-config` function, which reads Supabase function secrets and returns only the public client key. The service role stays in Supabase. There is no account system and no attached dataset. Sample figures and the sample person are labelled illustrative.
- **Consequence:** Screens can be reviewed without collecting personal data. They must not be described as operational.
- **Review:** Before any real personal data, complete the threat model, data-flow map, and the expert gates in the PRD.

## Open questions
Initial jurisdiction and legal entity; launch countries; data roles and lawful bases; data residency and transfers; encryption and key custody; on-device encryption; retention and deletion exceptions; child age thresholds; research ethics process; death-verification evidence; dataset licences; Human Survival Index method; any relationship to the Human Civilization Project; trademark and domain clearance. The preview app's package manager and single-app research route are recorded in ADR-011.
