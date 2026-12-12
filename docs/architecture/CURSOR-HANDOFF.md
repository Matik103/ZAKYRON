# Cursor execution mandate — ZAKYRON

**This is an execution task, not a planning or handoff-writing task.** The founder confirms that the local development environment and remote Supabase database are already connected and configured. Do not stop to ask for credentials, project setup, or a connection walkthrough unless a concrete command proves the existing connection is broken.

Target: finish the next usable ZAKYRON Archive milestone, integrate it with the existing application and connected Supabase project, verify it, and push the work.

## Mandatory working rules

1. Start by fetching the latest `main`, inspecting the full repository, reading `AGENTS.md`, the product requirements, architecture, privacy/security docs, and all existing migrations.
2. Inspect the actual local environment, Supabase CLI link, current remote migration history, schema, Auth settings, and existing Vercel deployment configuration. Do not assume documentation is newer than the live system.
3. Preserve all founder work. Do not reset, force-push, overwrite unrelated changes, or create parallel duplicate implementations.
4. Use the already connected local environment and remote Supabase project. Identify and verify the linked project ref before any write. Confirm it is the intended ZAKYRON project, inspect migration history and schema drift, and take/verify a database backup before applying migrations.
5. Apply reviewed migrations to the connected remote database. Do not silently skip a migration because it already exists; reconcile the remote migration history and actual schema safely.
6. Work in small, coherent commits. Push the implementation to `main` only after tests pass. If the repository workflow requires a branch, use a feature branch and merge it cleanly.
7. Do not end with another plan, status-only document, mock UI, or instructions for the founder to do the engineering. Implement the actual code and run it.
8. Never fabricate environment variables, database state, test results, deployments, or successful user journeys. If a real external blocker exists, show the exact command and error, continue with independent work, and clearly isolate the blocker.

## Milestone 1 — authenticated private archive

### A. Authentication and session security

- Install compatible versions of `@supabase/ssr` and `@supabase/supabase-js` using the package manager and update the lockfile.
- Implement server and browser Supabase clients using the existing project URL and publishable/anon key environment variables.
- Use secure server-managed cookies, HttpOnly, SameSite, appropriate Secure settings, and correct refresh handling. Never store auth tokens in localStorage or sessionStorage.
- Implement sign-up, email confirmation callback, sign-in, sign-out, and password recovery.
- Use generic authentication errors that do not disclose whether an email exists.
- Require a verified session for all private archive pages and mutations.
- Protect server actions/API routes as well as page navigation. RLS remains the final data boundary.
- Add accessible loading, validation, error, success, and expired-session states.

### B. Human Record

- Build a real authenticated record experience using the existing schema and shared TypeScript database contracts.
- Allow the account owner to create and edit a provisional self-authored record with only necessary descriptive fields and optional approximate/unknown birth information.
- Do not require government ID or biometrics to create a provisional self-record.
- Owner, record code, life status, evidence class, review status, and timestamps must be generated or controlled by database/server policy—not trusted from browser input.
- Label every self-authored fact as self-reported. Do not present it as identity verification or institutional validation.
- Prevent duplicate owner records gracefully and provide a safe recovery path.

### C. Private Life Timeline

- Implement real create/read/update/delete for the authenticated owner's events.
- Preserve exact, month-only, year-only, approximate, and unknown date precision without inventing dates.
- Keep all events private and self-confirmed.
- Add validation, empty states, edit/delete confirmation, and safe error handling.

### D. Consent and correction rights

- Build separate, unbundled consent choices for archive preservation, family access, research, health data, media, legacy preservation, legacy remembrance, and any future generated representation.
- Default every optional choice to off. Never bundle research with archive account creation.
- Record the current policy/explanation version with each append-only decision. Withdrawal is a new event; do not overwrite history.
- Implement correction-request intake without allowing owners to adjudicate or verify their own requests.
- Explain the practical effect of each choice in plain language.

### E. Private storage — only if safe controls are complete

- Keep direct uploads disabled unless server-issued upload intent, strict MIME allow-list, byte limits, checksum validation, malware scan/quarantine, object ownership checks, retention policy, and short-lived signed downloads are implemented and tested.
- Never make the bucket public. If these controls cannot be completed safely in this milestone, leave uploads visibly unavailable and finish the other workflows.

## Database and remote environment execution

- Inspect all migrations 001–004 and the connected remote schema before writing a new migration.
- Add forward-only, idempotent migrations for any missing schema/policy changes; never edit an already-applied migration.
- Verify RLS for anonymous access, owner access, and cross-user isolation for records, life events, evidence, archive metadata, consent, and corrections.
- Verify prohibited owner writes (verified/deceased status, staff/review fields, owner IDs, record codes, and shared visibility).
- Apply migrations to the already-connected remote project only after confirming project identity and backup.
- Run database tests against a local/test environment first, then safe read/write checks on the connected remote project.
- Do not seed fake people or fabricated population records into production.

## Public website and institutional consistency

- Keep the public website aligned with what is actually operating.
- Do not describe the archive as accepting contributions until the complete authenticated workflow is deployed and tested.
- Do not create public people search, a public identity directory, or public personal records.
- Do not invent Atlas statistics or research findings.
- Keep private personal histories separate from research datasets and public aggregate information.
- Never present an AI-generated representation as a person's consciousness, identity, or survival after death.

## Required tests and release checks

- Lint, unit tests, production build, and type checking.
- Auth sign-up/sign-in/confirmation/recovery/sign-out journeys.
- Unauthenticated requests cannot access private pages or server mutations.
- User A cannot read or mutate User B's records, events, consent, archive items, or corrections.
- Attempts to self-verify or alter protected database fields fail.
- Consent is granular, defaults off, and withdrawal appends a new decision.
- Timeline date precision and unknown dates survive round trips.
- Production migrations are applied and remote migration history matches the intended repository state.
- Verify the deployed application against the connected production environment if deployment access is available; do not claim deployment if no deployment occurred.
- Fix failures rather than merely documenting them. Re-run the full checks after fixes.

## Completion report

When finished, report:
- exact commit SHA and changed files;
- implemented user journeys;
- migrations applied and verified remote project identity (do not expose secrets);
- test commands and actual pass/fail results;
- deployment URL and deployment status, if deployed;
- any remaining blocker with exact evidence.

**Do not stop after writing this document. Execute the work.**
