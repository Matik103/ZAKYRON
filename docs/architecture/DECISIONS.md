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
- **Decision:** Evaluate Supabase/PostgreSQL as the initial platform.
- **Consequence:** Independently validate RLS, key management, backups, residency, vendor access, and media security before production.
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

## ADR-006 — Public lights are aggregates
- **Status:** Proposed
- **Decision:** The public globe shows anonymous population patterns. Persistent individual identity stays in the private archive.
- **Consequence:** The first atlas must not render one light per identifiable person.
- **Review:** If a later memorial layer is proposed, it needs its own consent design.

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

## ADR-010 — Visual system not yet selected
- **Status:** Open
- **Context:** The PRD records a recommended palette, type, and a supplied emblem.
- **Decision:** None yet. Three distinct directions must be shown before interface implementation.
- **Review:** Founder selection, then record the choice here.

## Open questions
Initial jurisdiction and legal entity; launch countries; data roles and lawful bases; data residency and transfers; encryption and key custody; on-device encryption; retention and deletion exceptions; child age thresholds; research ethics process; death-verification evidence; dataset licences; Human Survival Index method; package manager; whether the research app is separate at first release; any relationship to the Human Civilization Project; trademark and domain clearance.
