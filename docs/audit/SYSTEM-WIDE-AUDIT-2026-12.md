# ZAKYRON — System-wide product and engineering audit

**Audit date:** 27 December 2026  
**Audited baseline:** `main` at `3b068a6afc3f42c2a8427dab4a84eada5ca2a165`  
**Method:** Repository source review, route/component inspection, Supabase migration and RLS review, test/workflow review, and comparison against the current product/governance documents.  
**Evidence boundary:** This is a source-code and documentation audit. It is not a live browser walkthrough, production database inspection, penetration test, legal opinion, clinical/psychological validation, or WCAG certification. Production Supabase migration state and secret configuration were not accessible in this audit environment.

## 1. Executive assessment

ZAKYRON already has meaningful foundations: private-by-default records, append-only consent decisions, explicit provenance and verification states, private media storage, owner isolation, reviewer roles, public aggregation rather than individual map pins, moderated Human Perspectives, and a Legacy & Continuity release path with revocation and redemption checks.

The central weakness is not a lack of features. It is that several important features are more complete as screens and first-stage workflows than as end-to-end institutional services. The platform currently contains a number of disconnected or partially implemented domains, and its governing documents do not describe the software that now exists.

**Overall assessment: promising architecture and unusually thoughtful safeguards, but not ready to accept high-risk, sensitive, globally sourced human records at institutional scale.** The system should remain a controlled pilot until the critical security, rights, governance, evidence and operations gates are satisfied.

### Highest-priority findings

| Priority | Finding | Why it matters |
|---|---|---|
| P0 | Sensitive-data launch gates are not satisfied or evidenced | No completed legal operator/jurisdiction, full privacy notice, residency decision, independent security review, incident plan or tested restore evidence is documented. |
| P0 | MFA is specified but not implemented in the inspected sign-in flow | Account takeover would expose highly sensitive personal archives; staff access is especially consequential. |
| P0 | Staff disablement and authorization claims need a single revocation source of truth | Staff claims in JWT app metadata can outlive a staff-account status change until the token expires. |
| P0 | Media status `content_checked` is not malware scanning | Magic-byte/type checks do not establish that an uploaded PDF, image, audio or video file is safe. |
| P0 | Death verification has insufficiently explicit dispute and independent-review safeguards | A false status change can trigger posthumous release and affect the historical record. |
| P1 | Export, deletion and correction workflows are not complete end to end | People cannot yet reliably exercise all the rights promised by the product principles. |
| P1 | Legacy recipient access is based on a bearer email link | A forwarded, mistyped or compromised mailbox can expose selected private records to the wrong person. |
| P1 | Legacy worker lacks robust delivery claiming/idempotency | Overlapping or interrupted runs can create duplicate email delivery or invalidate previously sent links. |
| P1 | Human Archive is still a single-owner, single-person record model | It does not yet support the full family, ancestor, community and historical archive vision. |
| P1 | Research approval is not yet a governed data-access service | The current request/approval queue does not itself provision a scoped research workspace or controlled export. |
| P1 | Consent surfaces overlap and some options have no corresponding active workflow | People may grant a permission without understanding what it currently enables. |
| P1 | The product specification and build plan are materially stale | Engineering, users, funders and reviewers cannot rely on the documents as the current source of truth. |
| P2 | No mobile or dedicated research app exists; localization is not implemented | Global accessibility and long-term product reach are limited. |
| P2 | No end-to-end or visual regression suite is present in the repository test tree | CI success does not prove that real journeys work across devices and failure states. |

## 2. What exists today

### Application surfaces

- **Public website:** mission, methodology, governance, privacy, contact, Human Atlas, Human Perspectives, Programmes and research/mortality explanatory pages.
- **Human Archive web experience:** one provisional Human Record per account, timeline, personal media library, family-connection notes, consent, rights requests, contributions and Digital Legacy/Continuity.
- **Human Atlas:** MapLibre globe, public aggregate event data, and external demographic indicators.
- **Human Perspectives:** private drafts, public submissions, human review, media, comments/replies, reports, appeals, structured proposals and staff-curated collections.
- **Staff console:** perspectives moderation, Atlas/death review, corrections, rights requests, research-access requests, correspondence and staff administration.
- **Legacy & Continuity:** designated recipients, selected eligible items, date/death conditions, pause/revoke, scheduled worker, email delivery, one-time redemption and short-lived signed media links.

### Current gaps visible in the repository

- `apps/mobile` contains only a placeholder.
- `apps/research` contains only a placeholder.
- `packages/ui`, `packages/i18n`, and several planned shared packages are not implemented as a shared product system.
- `/research` and `/research/mortality` are explanatory pages, not an interactive research workspace.
- No full browser E2E journey suite is present; `tests/e2e`, `tests/integration`, and `tests/security` are placeholders.
- The inspected main-branch CI workflows pass, but the database CI script runs a narrower subset of the SQL tests than the repository contains.

## 3. Mission, information architecture and product coherence

### Strengths

The public mission is clear: preserve human histories, understand human life through evidence, and make knowledge useful to future generations. The product also correctly states that private archives are not research material by default and that a death report is not a verified death.

### Gaps

1. The public navigation foregrounds Human Atlas, Programmes, Human Perspectives and Research. Human Archive is less visible, and Legacy & Continuity is nested within the account area. This does not clearly communicate the four connected responsibilities of the institution.
2. The account link labelled “Your archive” routes directly to the Human Record rather than a genuine personal home/dashboard.
3. The Archive Overview is primarily explanatory/onboarding content. It does not function as a personal command centre showing record completeness, recent activity, pending reviews, permissions, continuity instructions and next actions.
4. Programmes are currently taxonomy and contribution-routing pages, not full operational programmes with objectives, projects, partners, milestones or measurable outcomes.
5. Human Perspectives and private archive contributions are separate experiences without a clear path for a person to decide whether a private story should remain personal, be shared publicly, or be included in a future legacy release.
6. The current website describes three connected responsibilities, but users encounter multiple destinations without a simple explanation of how a personal record can become a voluntary contribution, a reviewed historical fact, or a protected aggregate.

### Required direction

Build the information architecture around a consistent journey:

**My Human Archive → My Stories and Life Events → My Permissions → Legacy & Continuity → Voluntary Human Perspectives → Evidence and Review → Human Atlas → Governed Research.**

These are not automatic publication stages. Each transition must be explicit, purpose-limited and permissioned. A private memory must never become a public perspective, verified fact, map aggregate or research input merely because it exists in the archive.

## 4. Human Archive and personal-history model

### Strengths

- One provisional record can be created without a government ID.
- Life events default to private.
- Evidence is separate from self-reported facts.
- Verification fields are protected from ordinary owner edits.
- Correction requests exist.
- Private media is stored in a non-public bucket with owner-scoped policies.
- Family relationships do not automatically grant access.

### Gaps

1. **One record per authenticated account:** this supports a person documenting their own life, but not a community archivist, family custodian or historian preserving a deceased ancestor's record. The vision explicitly includes ordinary people, ancestors and community memory.
2. **Family connections are labels, not a family-access system:** the current family workflow stores a relationship and person label. It does not invite another person, verify a relationship, establish shared custody, or create scoped access.
3. **Written stories are not a first-class archive object:** the personal library is primarily media attachments; life-event descriptions and private perspective drafts are not a coherent personal narrative library.
4. **The legacy allow-list currently covers private life events and eligible media attachments, not the full range of written stories, research notes, family histories and other meaningful archive objects the vision implies.**
5. **No cross-object search, tags, collections, chronology editing, narrative chapters or durable export bundle** is evident in the current user-facing archive.
6. The Human Record is locked after creation. The correction workflow asks for a reason and evidence, but the user does not submit structured proposed field values. The staff message explicitly says accepting a request does not rewrite the record. This is not yet a complete correction journey.
7. Some archive pages rely on query `data` without consistently surfacing query errors. A service failure can look like an empty archive rather than an unavailable service.

### Required direction

Introduce a **Human Record + Archive Objects** model:

- A person record describes the subject and its evidence/identity status.
- Archive objects represent stories, letters, oral histories, photographs, recordings, documents, life events, knowledge notes and other preserved material.
- Each object has creator, subject(s), source/provenance, date precision, language, rights, consent, visibility, retention, version history and permitted uses.
- Relationships are explicit claims with their own source and dispute state, not assumed truth.
- A custodian may help preserve a historical or deceased person's record without claiming to be that person or gaining rights over unrelated private material.
- Every object remains private by default and can be selected independently for family access, public contribution, research or legacy only where the person has the authority to grant that permission.

Do not implement a global searchable family tree or public people directory.

## 5. Legacy & Continuity

### Strengths

The current implementation is materially beyond a simple preference page. It supports named recipients, individual release rules, explicit item selection, three release conditions, consent checks, pause/revoke, a scheduled worker, hashed tokens, one-time redemption and short-lived signed media URLs. It correctly distinguishes preservation from remembrance and does not offer AI avatars.

### Gaps and risks

1. **Recipient identity is not strongly bound to the named person.** A name and email address are entered by the owner, but the recipient does not verify their address or establish an identity before the release event. A typo, mailbox compromise or forwarded email can give the bearer access.
2. **The access token is carried in the URL query string.** It is not redeemed by a GET request, which is good, but it remains in browser history and may appear in request logs or diagnostics. Exchange it for a short-lived server-side session and remove it from the visible URL immediately.
3. **Worker concurrency and idempotency:** the worker reads `queued` and `failed` rows without first claiming them in a transaction. A second invocation or interrupted run can mint a new token and send another email. The Resend idempotency key includes a newly generated token hash, so a retry is not stable across runs.
4. **No explicit `processing`/lease state, attempt counter, retry schedule, dead-letter queue or operator reconciliation view** is evident in the delivery model.
5. **Only selected life events and media attachments are selectable.** The feature cannot yet release a complete written life story, a set of letters, a family history or a structured knowledge contribution as a first-class object.
6. Recipient email is sent only at release time. There is no advance address confirmation, recipient decline flow, or recipient-side account/stronger authentication option.
7. The user can pause/revoke instructions, but the product must clearly distinguish what can be stopped before redemption from already viewed or downloaded copies and already-issued signed URLs.
8. The date-only condition explicitly releases on a date while the owner is living or after death. This is a valid option, but it must be visually distinct from “after verified death” so a user does not accidentally schedule a living release when they intended a posthumous one.
9. The release worker is an institutional critical path. It needs operational monitoring, alerting, run history, safe replay, delivery reconciliation and a tested disaster-recovery procedure—not just a cron schedule.
10. There is no complete independent legal/ethical operating framework for disputed instructions, coercion, incapacity, minors, abusive relationships, conflicting recipients or posthumous challenges.

### Required direction

- Verify each recipient address while the owner is alive, without granting access.
- Offer an optional recipient account or stronger recipient verification at release; email possession alone should not be represented as proof of identity.
- Use a server-side release-session exchange; never keep a bearer token in browser history longer than necessary.
- Implement a transactional outbox and delivery state machine: `eligible → claimed → sending → sent → accessed/expired/revoked/failed`.
- Use a stable idempotency key per delivery attempt policy and a database lease/lock to prevent overlapping workers.
- Add recipient decline, owner notification, safe retry, delivery audit and clear copy/download limitations.
- Make all eligible archive objects selectable, not just media and timeline events.
- Keep incapacity and emergency continuity disabled until separate legal authority and safeguards are approved.
- Do not use inactivity alone as proof of death or incapacity.

## 6. Death reporting and evidence integrity

### Strengths

- A report does not automatically change life status.
- The subject's record code is not used as a public search endpoint.
- Reports are rate-limited and private.
- Review decisions and notes are stored.
- A verified death event is used for Atlas aggregates and may activate the posthumous continuity condition.

### Critical gaps

1. The third-party form accepts a free-text relationship and source description. The source type includes a family witness account. The database requires a minimum description length, but that is not a verification standard.
2. The inspected workflow permits a single reviewer to make the final decision. The consequences are high because a verified death can trigger Legacy & Continuity.
3. No complete independent second-review rule, conflicting-evidence workflow, subject/representative challenge window, emergency freeze, or explicit reversal/appeal state is evident.
4. The correction request flow is not a substitute for a dedicated false-death or disputed-identity process.
5. A report may be submitted by any signed-in user who has the record code; the free-text relationship is not itself verified.
6. Reviewers need a documented evidence hierarchy, conflict-of-interest controls, reviewer separation, and an audit trail that records the basis for a decision.
7. The public aggregation threshold is not a complete disclosure-control method. A minimum cell count of ten is useful, but small-area/time combinations and comparisons across releases can still create disclosure risks.

### Required direction

Treat death verification as a **high-impact, multi-stage decision**:

- intake and identity/record matching;
- source classification and authenticity review;
- independent reviewer assessment;
- second review for high-impact or disputed cases;
- notification/objection procedure where safe and legally appropriate;
- decision with reason and evidence references;
- appeal/reversal process;
- only then update life status and trigger downstream continuity.

A disputed death state must be able to freeze future releases and public aggregation without destroying the evidence history. A correction or appeal must not silently erase the earlier decision.

## 7. Human Perspectives and Programmes

### Strengths

Human Perspectives has a clear non-social-media philosophy: no likes, followers, popularity ranking or endless feed. It includes human review, public/private submission, media, moderated comments, one-level replies, reporting, appeals, structured proposals and curated collections.

### Gaps

1. The private contribution system is separate from the personal archive. A private reflection cannot yet be treated as a first-class personal archive object or selected for Legacy & Continuity.
2. The public detail page loads at most 200 comments ordered oldest-first. There is no visible pagination in the inspected page. Once a discussion grows beyond that cap, later comments can become inaccessible.
3. No user-facing notification centre or reliable notification path for moderation decisions, replies, appeals or proposal changes is evident.
4. The manual “human-authored” check is an editorial control, not proof that AI assistance was absent. The policy should distinguish authorship responsibility from technical detection.
5. Proposal lifecycle stages are useful, but they do not yet constitute a full evidence-backed project/collaboration workflow with milestones, owners, dependencies, outcomes and post-project learning.
6. Programmes currently behave as taxonomy and contribution-routing categories. Their name can imply operational initiatives that are not yet present.
7. Staff-curated collections are editorial groupings, not evidence of institutional endorsement. That distinction is already stated and should remain.
8. Language is fixed to English in the inspected interfaces. The profile has a preferred-language field, but a functioning localization system is not present.

### Required direction

- Make a private story/knowledge object reusable across the Archive, Perspectives and Legacy under separate permissions.
- Add comment pagination or cursor-based loading, including newest activity without popularity ranking.
- Add a private notification inbox with user-controlled channels and privacy-preserving email content.
- Define programme records separately from the taxonomy: purpose, accountable lead, projects, partners, milestones, evidence and outcomes.
- Support original-language contributions, human-reviewed translations and visible translation provenance.
- Preserve the calm, considered discussion model; do not add engagement mechanics.

## 8. Human Atlas and Research

### Human Atlas strengths

- Individual locations are not published as public points.
- Public aggregates are generated from reviewed events.
- The schema enforces a minimum count of ten per cell.
- External World Bank indicators are stored separately from ZAKYRON archive events.
- Public methodology text explains missing coverage and uncertainty.

### Gaps

1. The public aggregate endpoint returns a fixed maximum of 1,000 rows with no pagination or explicit truncation signal.
2. The current 1-degree grid and minimum count of ten are not, by themselves, a complete privacy-preserving publication policy. Complementary suppression, differencing review, temporal/geographic disclosure analysis and release versioning are needed.
3. The aggregate `event_type` uses `death_report` even when the row represents a reviewed death event. The naming should distinguish the submitted report from the verified event published to the Atlas.
4. The current external demographic snapshot supports a small set of World Bank indicators, with a limited period. The Mortality Observatory page is currently explanatory rather than a fully functioning mortality research product.
5. Source metadata exists, but the system needs a governed source catalogue: licence, version, retrieval date, transformations, coverage, update cadence, quality notes and retirement status.
6. There is no complete independent disclosure review process for aggregate publication.

### Research gaps

1. Researchers can submit an access request and staff can record an approval/decline.
2. Approval does not yet create a scoped dataset grant, researcher workspace, time-limited access, export permission or audit record of data access.
3. There is no implemented researcher application in `apps/research`.
4. No complete research ethics/IRB-equivalent review, data-use agreement, publication review or data-export workflow is evident.
5. Health-data consent exists as a concept, but no health-data domain should be treated as operational based on the current interface alone.

### Required direction

Build Research as a separate governed environment. Approval must be a workflow that provisions a named project, data scope, permitted operations, expiry, output review and access logs. Never turn a research request into a broad query path into the personal vault.

## 9. Rights, consent and trust

### Export

The current JSON export is a useful first step, but it is incomplete relative to the user-facing promise. The inspected query omits full contribution bodies and proposal details, family relationship records, archive media metadata/files, submitted death reports, and a portable bundle of original files. It should not be described as a complete archive export until its manifest and coverage are tested against every data domain.

### Deletion

The user can submit a deletion request and staff can mark the request completed/declined. The inspected action explicitly states that marking a request completed does not erase backups or another person's record. A real deletion workflow must orchestrate live rows, media objects, replicas, derived data, caches, exports, logs, legal holds and backup expiry, with a clear completion report.

### Correction

The correction workflow records a reason and allows review. Accepting a request does not itself update the locked record. A structured proposed correction and a controlled apply/reject workflow are required.

### Consent

There are account-level choices and record-level consent grants. Some account options (such as public publication, research participation and family sharing) are described as not immediately enabling the corresponding feature. The record consent screen has overlapping purposes. This is defensible as a staged product, but it creates a comprehension problem.

Required direction:
- one consent registry with explicit scope (account, person, archive object, research project, recipient, purpose);
- immutable decision history and versioned plain-language notices;
- every toggle maps to a current operation or is labelled as a future preference rather than an active permission;
- withdrawal effects are described before confirmation and applied across queues, cached grants, scheduled work and downstream data;
- export, correction and deletion have end-to-end status and completion evidence.

## 10. Security and operational readiness

### Strengths

- Supabase RLS is used across sensitive tables.
- Private media storage and signed URLs are used.
- Server actions validate inputs.
- Sensitive operations use database functions and staff/reviewer checks.
- Main-branch CI currently reports successful repository hygiene, web CI and database CI.

### Critical gaps

1. **MFA:** the inspected user and staff sign-in forms use email/password. The PRD requires MFA before sensitive data. Implement and enforce step-up MFA for staff, reviewers and high-risk owner actions before any real sensitive-data rollout.
2. **Staff revocation:** staff roles are reflected in app metadata. Disabling a staff account changes the database row, but the inspected disable path does not also clear claims/revoke existing sessions. JWT claims can remain usable until token expiry. Use the active staff-account table as the authorization source of truth for privileged database functions, and revoke sessions/claims when disabling or changing roles.
3. **Media safety:** file signatures, declared MIME and size are checked. This is not antivirus scanning, content disarm/reconstruction, metadata sanitization or safe transcoding. Do not call this malware scanning.
4. **Sensitive access audit:** moderation events and review records exist, but a unified access audit for staff viewing private evidence/media, recipient releases, exports and rights actions is not evident.
5. **Key management:** private storage and signed URLs are useful controls, but the architecture does not yet document a dedicated key-management and cryptographic recovery design for century-scale preservation.
6. **Backup/restore:** no evidence of a tested restore exercise or documented RPO/RTO is included in the repository review.
7. **Incident response:** no complete operational playbook, notification decision tree, on-call ownership or tabletop exercise is evidenced.
8. **Rate limits and abuse:** rate limits exist for selected forms, but the system needs a unified abuse model for authentication, uploads, release redemption, recipient probing, reviewer actions and automated workers.
9. **Upload resource use:** the server downloads uploaded objects into memory to verify content and compute a checksum. Each file can be up to 50 MB and a form can include multiple files. Move scanning and expensive processing to a bounded asynchronous pipeline.

## 11. Engineering and test architecture

### Current strengths

- A modular Next.js/TypeScript application.
- Supabase/Postgres with migrations, RLS, Edge Functions and database functions.
- Vitest tests for input, consent, navigation, Atlas aggregation, media, proposal and discussion behavior.
- SQL security tests for owner isolation, media, Atlas, Legacy and staff roles.
- Main-branch checks were successful at the audited commit.

### Gaps

1. The repository is not yet the multi-surface monorepo described by the architecture documents: mobile/research apps and shared packages are placeholders.
2. The database CI script currently runs the programme contract/RLS, admin staff RLS and Legacy RLS tests. Other existing SQL tests, including Atlas and media security suites, are not all invoked by that script.
3. E2E, integration and security test directories are placeholders. There is no full automated journey from registration through archive creation, consent, upload, public contribution, review, death dispute, legacy release and recipient redemption.
4. No visual regression or accessibility automation is evident.
5. Some route handlers and server components issue direct Supabase queries with inconsistent error handling and repeated query logic.
6. The Atlas globe component is very large and combines map lifecycle, data fetching, search, demographic views, rendering and interaction state. Split it into testable hooks and focused components.
7. Consent, event verification, rights, media and legacy state transitions should be expressed as explicit domain services/contracts rather than duplicated assumptions across pages, actions and SQL.
8. A polymorphic media attachment table links to multiple parent types without conventional foreign keys. The current RLS checks help, but integrity and cleanup should be formalized in a content-object domain model.

## 12. Human experience and behavioural design

ZAKYRON is not an ordinary productivity app. It asks people to document intimate parts of their lives and make decisions involving family, death, memory and future access. The interface must be calm, understandable and non-coercive.

### Principles to adopt

- **Autonomy:** the person can say no, pause, revise and leave without penalty.
- **Comprehension:** show exactly what is stored, who can see it, what happens next and what cannot be undone.
- **Emotional safety:** avoid fear-based or guilt-based copy; use neutral language around death, legacy and remembrance.
- **Control before consequence:** show a plain-language preview of each release rule, recipients and selected objects before activation.
- **No false reassurance:** distinguish private storage, backup, preservation, legal inheritance and recipient access.
- **Third-party dignity:** a person's archive may contain other living people's correspondence, images and sensitive information. The owner cannot grant rights they do not possess.
- **Accessibility and inclusion:** support low bandwidth, assistive technology, different literacy levels, original languages and people without civil registration documents.
- **Grief-aware delivery:** a legacy email can arrive at a vulnerable moment. Recipient verification, opt-out/decline, restrained subject lines and clear support information matter.
- **No therapeutic claims:** reflective tools may help people document experiences, but ZAKYRON should not imply that it provides therapy, diagnosis or clinical support.

### Priority UX changes

1. Create a true Archive Home dashboard with a simple “continue where you left off” model.
2. Replace long, high-stakes forms with short steps, plain-language examples and saveable drafts.
3. Add a “preview exactly what will happen” review step for every permission and release instruction.
4. Distinguish “private archive”, “public contribution”, “verified fact”, “aggregate data” and “research use” visually and linguistically.
5. Add contextual help and a clear way to reverse or pause an action where possible.
6. Test with people from different countries, ages, literacy levels, disabilities and family circumstances before expanding.

## 13. Target architecture

Adopt a modular monolith first. Do not introduce microservices until measured scale or isolation requirements justify them.

### Domain boundaries

1. **Identity & Access:** accounts, profiles, authentication, MFA, staff, recipient identity and session lifecycle.
2. **Human Archive:** person records, archive objects, life events, narrative stories, media, provenance and relationships.
3. **Consent & Rights:** scoped consent ledger, notices, correction, export, deletion and legal holds.
4. **Legacy & Continuity:** recipients, recipient verification, release rules, selected objects, condition evaluation, outbox, delivery, access sessions and audit.
5. **Evidence & Verification:** source records, evidence classes, review cases, independent review, disputes, appeals and decision history.
6. **Human Perspectives:** public/private contributions, comments, moderation, proposals and collections.
7. **Programmes:** institutional programme definitions, workstreams, projects, milestones, partners and outcomes; keep taxonomy separate.
8. **Human Atlas:** source catalogue, reviewed event feed, aggregate publication, disclosure controls and versioned snapshots.
9. **Research:** researcher identity, protocol/ethics review, project grants, data scopes, secure workspace, output review and export.
10. **Governance & Audit:** role assignment, separation of duties, access logs, incident management, transparency reports and vendor oversight.

### Shared platform capabilities

- A versioned archive-object/content model.
- A scoped authorization service and explicit permission matrix.
- A transactional outbox for emails and background work.
- A durable job state machine with retries, leases and dead-letter handling.
- A provenance graph linking claims, sources, evidence, decisions and published derivatives.
- A notification inbox with user-controlled delivery preferences.
- A localization and accessibility system.
- A shared design system and generated database/API contracts.

## 14. Rebuild roadmap and gates

### Phase 0 — Stop-risk and establish truth (P0)

- Confirm legal operator, jurisdiction, controller/processor roles, data categories, retention, residency and vendor list.
- Keep sensitive-data intake gated until counsel and security review are complete.
- Enforce MFA/step-up auth for staff and sensitive owner actions.
- Fix staff disablement/role revocation and audit privileged reads.
- Add malware scanning, metadata handling and bounded media processing.
- Establish incident response, tested backups, restore drills and operational monitoring.
- Review death verification and legacy release safeguards.

### Phase 1 — Repair rights and state correctness (P1)

- Complete structured correction workflow.
- Implement deletion orchestration and evidence of completion.
- Expand export to every user-owned data domain and original media.
- Unify consent scope and explain actual consequences.
- Add service-unavailable states instead of false empty states.
- Add notification and audit infrastructure.

### Phase 2 — Unify the human archive (P1)

- Create a first-class archive object model for stories, letters, oral histories, media, documents and life events.
- Support custodianship for historical/deceased people under a separate authority model.
- Introduce carefully scoped family invitations and sharing.
- Connect private archive objects to Legacy & Continuity without automatic publication.
- Make archive corrections versioned and reviewable.

### Phase 3 — Harden Legacy & Continuity (P1)

- Recipient verification and decline.
- Secure access-session exchange and URL-token hygiene.
- Transactional outbox, delivery lease, stable idempotency and safe retries.
- Multi-party death review, challenge/appeal and release freeze.
- Full object allow-list and release preview.
- End-to-end simulation tests for scheduled, verified-death, revoked, paused, expired, failed and contested releases.

### Phase 4 — Connect Perspectives and Programmes (P2)

- Allow a private archive story to be deliberately submitted as a public perspective through a clear copy/consent boundary.
- Add comment pagination, notifications and better contribution lifecycle feedback.
- Turn programme taxonomy into explicit operational programme records only when the institution has accountable programme owners and work.
- Support original language and human-reviewed translation.

### Phase 5 — Atlas and Research (P2)

- Add source catalogue, dataset licences, provenance and update status.
- Add pagination/versioned aggregates and disclosure review beyond a simple cell threshold.
- Build actual mortality and demographic views with sourced methods.
- Provision research access through scoped grants, time limits, secure workspace and logged exports.
- Keep private archive data outside research by default.

### Phase 6 — Mobile and global inclusion (P2)

- Build the dedicated mobile app after the archive object and permission contracts stabilize.
- Add offline drafts only after on-device encryption and recovery decisions.
- Implement localization, low-bandwidth media workflows and accessibility testing.

### Acceptance gate for each phase

A feature is not complete when its screen exists. It is complete only when the user journey, state machine, authorization, audit trail, failure recovery, export/deletion impact, accessibility, tests and operating owner are documented and verified.

## 15. Product non-goals

- No public people search or universal identity registry.
- No automatic death or incapacity inference from inactivity.
- No AI avatar, voice clone or conversational simulation of a deceased person in the current roadmap.
- No use of private archives for model training or research without separate, explicit, governed authorization.
- No sale of personal memories or identifiable archive data.
- No likes, follower counts, trending or popularity rankings in Human Perspectives.
- No claim that a grant, partnership, legal entity, research approval or verification standard exists until it is documented and operational.

## 16. Evidence and files reviewed

The review included the main application routes and components for Archive, Legacy, Human Atlas, Human Perspectives, Programmes, Research, admin review and account flows; Supabase migrations for the foundation, media, Atlas, staff, programme platform and Legacy; relevant RLS tests; CI workflows; and the README, PRD, build plan, system architecture, privacy and stewardship documents.

Key source paths:
- `apps/web/lib/site-nav.ts`
- `apps/web/components/archive-onboarding.tsx`
- `apps/web/components/legacy-continuity-workspace.tsx`
- `apps/web/lib/archive/legacy-continuity-actions.ts`
- `supabase/functions/legacy-continuity/index.ts`
- `supabase/migrations/20261227000200_legacy_continuity_hardening.sql`
- `supabase/migrations/20261227000300_legacy_latest_consent.sql`
- `apps/web/app/api/archive/export/route.ts`
- `apps/web/lib/archive/media-actions.ts`
- `apps/web/lib/archive/media-content.ts`
- `apps/web/app/perspectives/[id]/page.tsx`
- `apps/web/app/research/mortality/page.tsx`
- `apps/web/app/admin/(console)/rights/page.tsx`
- `apps/web/app/admin/(console)/research/page.tsx`
- `supabase/migrations/20261214000100_human_atlas_geography.sql`
- `supabase/migrations/20261214000200_atlas_event_review.sql`
- `supabase/migrations/20261225000200_admin_staff_review.sql`
- `.github/workflows/web-ci.yml`
- `.github/workflows/programme-platform-db-ci.yml`
- `scripts/test-programme-platform-local.sh`

## 17. Final verdict

ZAKYRON's strongest differentiator is not any one page or feature. It is the potential to connect personal memory, voluntary public testimony, verified evidence, aggregate understanding and intergenerational continuity while keeping their permissions separate.

The existing code has begun that work. The next step is not to add more features indiscriminately. It is to make the current ones coherent, rights-complete, secure, contestable and operationally trustworthy. The institution must earn the right to preserve sensitive histories before it tries to preserve them at global scale.
