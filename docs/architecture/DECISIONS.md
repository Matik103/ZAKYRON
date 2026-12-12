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

## Open questions
Initial jurisdiction and legal entity; launch countries; data roles and lawful bases; data residency and transfers; encryption/key architecture; retention and deletion semantics; child/guardian model; research ethics/access; verification and disputes; funding and independent governance; brand/name clearance.
