# Cursor handoff — ZAKYRON platform foundation

Target branch: main. Fetch the latest main head before editing; do not reset or force-push.

## Included in this handoff

- Supabase schema migrations 001–003.
- Owner-scoped RLS and server-only verification boundaries.
- Metadata-only audit trail.
- Shared TypeScript contracts at packages/types/src/database.ts.
- Database deployment and security requirements.

## Implementation order

### 1. Verify repository and runtime
- Fetch latest main and preserve commits after this handoff.
- Run web CI commands and inspect every migration.
- Do not deploy migrations to production automatically.
- Confirm Next.js version and add a compatible Supabase SSR integration. Update package-lock only through npm.

### 2. Authentication
- Implement signup, email verification, sign-in, sign-out, password reset, and session refresh.
- Use @supabase/ssr with secure HttpOnly cookies.
- Do not store tokens in localStorage/sessionStorage.
- Protect archive routes and require verified email.
- Use accessible errors without revealing whether an email is registered.

### 3. Human Record
- Create a provisional record for the authenticated user, with explicit user review.
- Owner can view/edit permitted descriptive fields only.
- Never accept client values for owner_user_id, record_code, life_status, evidence_class, archived_at, reviewed_at, or review_outcome.
- Do not require government ID or biometrics for a provisional self-authored record.
- Label self-reported facts and unknown/approximate dates clearly.

### 4. Life Timeline
- Add, edit, and delete own private events.
- Preserve unknown and approximate date precision.
- User-authored events remain self-confirmed; do not display verification badges.
- Keep event visibility private until a separately reviewed sharing model exists.

### 5. Consent and rights
- Render separate, unbundled choices for archive, family access, health, research, media, legacy preservation, legacy remembrance, and any future generated representation.
- Default every optional choice to off.
- Record policy and explanation version on every decision.
- Append withdrawal as a new decision; never overwrite prior consent.
- Build correction request intake; do not enable self-service verification resolution.

### 6. Storage
- Do not enable direct client upload yet.
- First implement signed upload intent, MIME allow-list, byte limits, checksum, malware scanning/quarantine, object ownership validation, retention, and short-lived signed downloads.
- Never make the archive bucket public.

### 7. Verification and administration
- Separate staff role from ordinary user.
- Build auditable review queue with least privilege and dual review for sensitive status changes.
- Death reports remain death_reported until reviewed under a documented evidence policy.
- Do not add a public people search.

### 8. Tests and release gates
- Add local Supabase integration tests for cross-user RLS and prohibited writes.
- Add Playwright auth, record, timeline, consent, and correction journeys.
- Add negative tests for storage path guessing, role escalation, and audit tampering.
- Run lint, unit tests, production build, SQL lint, and database tests.
- Do not call the archive production-ready until migration deployment, restore drill, threat model, privacy review, incident process, and independent security review are complete.

## Product boundaries

ZAKYRON is not a social network, public identity directory, genealogy product, or AI-afterlife service. Private personal history is not research data by default. The public Atlas uses sourced aggregate information only. A generated representation is never described as a person's consciousness or survival.
