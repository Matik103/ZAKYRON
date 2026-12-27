# ZAKYRON — Target product and technical architecture

**Status:** Proposed target architecture based on the 27 December 2026 system audit. It is not a production schema or legal policy.  
**Governing principle:** Preserve human experience without converting private lives into public data by default.

## 1. The product model

ZAKYRON should be understood as one institution with connected but permission-separated capabilities:

- **Human Archive:** people and communities preserve stories, knowledge, records and experiences.
- **Legacy & Continuity:** people decide what selected archive objects may be preserved and who may access them under verified conditions.
- **Human Perspectives:** people intentionally contribute experiences, questions, ideas and proposals to a moderated public conversation.
- **Evidence & Verification:** claims are linked to sources, evidence, accountable decisions, corrections and disputes.
- **Human Atlas:** reviewed, disclosure-controlled aggregate views show patterns across place and time.
- **Research:** approved projects use scoped, minimized and logged datasets, never unrestricted personal vault access.
- **Programmes:** accountable institutional workstreams translate research and contributions into projects, partnerships and outcomes.

These capabilities are not a linear pipeline. A private story does not automatically become public, verified, aggregated or research-eligible.

## 2. Core user journeys

### A. Person preserving their own life story

1. Learn what ZAKYRON is and what it is not.
2. Create an account with accessible recovery and appropriate MFA/step-up authentication.
3. Create a provisional Human Record with clear evidence status.
4. Add life events, written stories, media, knowledge notes and sources.
5. Organize items into a timeline and personal collections.
6. Review privacy, retention, export and correction options.
7. Optionally select individual objects for a separate purpose: family sharing, public perspective, research participation or legacy release.
8. See a clear history of permissions and actions.

### B. Family or community preserving another person's history

1. State the subject of the record and the submitter's role.
2. Explain the authority and source for each contribution.
3. Keep the record provisional where authority or evidence is uncertain.
4. Notify/consult the subject or authorized custodian where appropriate and safe.
5. Record disagreement and competing accounts without silently merging them.
6. Apply special rules for minors, vulnerable people, deceased people and contested relationships.
7. Never imply that the submitter owns the subject's identity or private correspondence.

### C. Private memory becoming a public perspective

1. The contributor chooses a specific story or writes a new perspective.
2. The interface explains that public publication is a separate act.
3. The contributor reviews names, faces, location, third-party information and media rights.
4. Human moderation reviews publication.
5. The public page labels testimony, opinion, estimate, documented event or proposal accurately.
6. Comments and replies are moderated and paginated.
7. The contributor can unpublish, appeal and understand what already-public copies may remain.

### D. Legacy release

1. Owner grants separate preservation and remembrance permissions.
2. Owner adds a recipient and verifies the contact address while alive.
3. Owner chooses one or more specific archive objects.
4. Owner selects a release condition and reads a plain-language simulation.
5. Owner reviews, confirms, pauses or revokes instructions.
6. The condition engine checks current consent, object eligibility, recipient status and any required verification.
7. A transactional outbox creates a delivery record.
8. A worker claims the delivery with a lease and stable idempotency key.
9. Recipient completes a secure access step; a bearer token is exchanged for a short-lived session.
10. Each selected object is served with short-lived access and a complete audit trail.
11. Owner-facing status, failed attempts and recovery paths are available where possible.

### E. Researcher access

1. Researcher identifies themselves and their institution.
2. Project states research question, protocol, purpose, data scope, retention and publication plan.
3. Research/ethics review approves, narrows or rejects the scope.
4. A named project grant is provisioned with expiry and allowed operations.
5. Researcher works in an isolated workspace on aggregate or appropriately de-identified data.
6. Exports undergo disclosure and output review.
7. All access and exports are logged.
8. Grant expires or is revoked; outputs and retained copies follow the approved agreement.

## 3. Domain model

The database should evolve around explicit domain boundaries. Do not replace the current schema in one destructive migration.

### Identity & Access
- Account and profile
- Authentication factors and recovery
- Staff account and role
- Recipient identity/contact verification
- Session, step-up and revocation state

### Human Archive
- Human subject record
- Archive object
- Object version
- Media blob and derivative
- Life event
- Story/narrative
- Evidence source
- Subject/creator/custodian relationship
- Object-to-object and person-to-person relationship claims

### Consent & Rights
- Consent notice/version
- Consent decision and withdrawal
- Scope: account, subject, object, recipient, research project
- Purpose and permitted operation
- Correction case
- Export job and manifest
- Deletion case and erasure ledger
- Legal hold and retention rule

### Legacy & Continuity
- Trusted recipient
- Recipient verification
- Release instruction
- Release condition
- Selected archive object
- Eligibility evaluation
- Delivery outbox
- Delivery attempt and lease
- Access session/token
- Recipient decline/revocation
- Release audit event

### Evidence & Verification
- Claim
- Evidence item
- Source institution/reference
- Review case
- Reviewer assignment
- Decision and rationale
- Conflict/dispute
- Appeal/reversal
- Published fact/aggregate eligibility

### Human Perspectives
- Contribution
- Publication consent
- Media rights declaration
- Moderation case/event
- Comment/reply
- Report/appeal
- Proposal and lifecycle evidence
- Curated collection

### Human Atlas
- External source catalogue
- Dataset version and licence
- Ingested observation
- Reviewed archive event
- Aggregation job
- Disclosure review
- Published aggregate snapshot
- Correction and withdrawal record

### Research
- Researcher identity and institution
- Project/protocol
- Ethics review
- Data-use agreement
- Scoped grant
- Workspace
- Export request
- Output disclosure review
- Access log and grant expiry

### Governance & Audit
- Staff role assignment
- Separation-of-duties policy
- Sensitive read/access event
- Privileged action
- Incident
- Transparency report
- Vendor/subprocessor register

## 4. Shared technical patterns

### Authorization
- Database-backed active staff authorization is the source of truth for privileged operations.
- MFA and step-up authentication are required for reviewers, administrators, exports and high-risk legacy changes.
- RLS is defence in depth, not the only authorization layer.
- Each server action validates user, scope, state transition and object ownership.
- Recipient access is a separate identity/access boundary, not a normal archive account with broad privileges.

### Consent
- Consent is scoped, versioned and append-only.
- The current decision is computed deterministically.
- Each operation checks the current decision at execution time, not only at scheduling time.
- A withdrawal invalidates queued jobs and unredeemed sessions; already downloaded copies are explained as outside ZAKYRON's technical recall.
- A consent control must correspond to a real operation or be clearly marked as a future preference.

### Evidence
- Separate claim, source, evidence, reviewer decision and publication status.
- Never overwrite a contested claim without preserving history.
- High-impact status changes require independent review and a challenge/appeal process.
- Evidence labels describe provenance and confidence, not human worth.

### Media
- Uploads enter quarantine.
- Validate size and file structure, malware-scan, strip or control sensitive metadata, generate safe derivatives, and record a checksum.
- Never serve untrusted originals inline by default.
- Keep private originals and public derivatives in separate access boundaries.
- Use bounded asynchronous processing rather than loading many large files into server memory.

### Background work
- Use a transactional outbox.
- Jobs have state, lease, attempt count, next retry, idempotency key, last safe error and dead-letter status.
- Workers are safe to run more than once.
- High-impact jobs re-evaluate consent and authorization immediately before execution.

### Audit
- Record who performed a sensitive action, what object was affected, purpose, authorization basis, time, decision and outcome.
- Avoid copying sensitive content into logs.
- Record staff reads of sensitive media and archive records, not only writes.
- Restrict audit log access and define retention.

## 5. Experience architecture

### Public
- Mission and principles
- How ZAKYRON works
- Human Archive entry point
- Human Atlas
- Human Perspectives
- Programmes
- Research and methodology
- Governance, privacy, security, contact

### Personal workspace
- **Home:** status, recent work, next action, pending decisions and alerts.
- **My Record:** person record and provenance.
- **My Stories:** written narratives, media and knowledge objects.
- **Timeline:** events and evidence.
- **People & Access:** family/relationships, invited collaborators and recipient designations, with distinct labels for each.
- **Permissions:** consent, audience and retention.
- **Legacy & Continuity:** recipients, selected objects, conditions, preview and release history.
- **My Contributions:** public/private perspectives and proposals.
- **Rights & Security:** export, correction, deletion, sessions, MFA and privacy requests.

### Staff workspace
- Role-specific queues
- Review case details and evidence
- Conflict-of-interest declaration
- Reasoned decision and second review
- Access history and audit
- Appeals/disputes
- Operational monitoring for scheduled jobs and failures

## 6. Product principles and psychological safety

1. No coercive onboarding or fear-based legacy copy.
2. No guilt or pressure to document one's life.
3. Users can leave fields blank and preserve uncertainty.
4. A person's value is never scored.
5. A family relationship is not a permission grant.
6. A recipient is not automatically a legal heir or executor.
7. A memorial is not a simulation of the deceased.
8. The user sees consequences before confirming a high-impact action.
9. Grief-sensitive communications are restrained, expected and optionally declined.
10. Third-party privacy is treated as part of every archive decision.
11. The system is usable without a government ID where lawful and appropriate.
12. Low bandwidth, assistive technology and language inclusion are architectural requirements.

## 7. Rebuild sequence

1. **Safety and operations:** legal operator, jurisdictions, MFA, staff revocation, access audit, media scanning, incident response and backup restore.
2. **Rights completion:** complete export, correction, deletion and scoped consent.
3. **Archive object model:** first-class stories, media, documents, life events, provenance and custodianship.
4. **Legacy hardening:** verified recipients, safe sessions, idempotent delivery, dispute freeze and full object selection.
5. **Perspectives/Programmes connection:** explicit archive-to-public publication, notifications, pagination and real programme records.
6. **Atlas/Research:** source registry, disclosure control, research workspace, scoped grants and logged exports.
7. **Mobile/localization:** dedicated mobile experience and human-reviewed translations.

Every phase must ship with migration plan, rollback, RLS tests, end-to-end tests, accessibility checks, operator runbook and updated public claims.

## 8. Explicit non-goals

No universal identity registry, public people search, automatic death detection, AI avatar/voice cloning, private archive model training, data sale, engagement ranking, or unrestricted researcher access.
