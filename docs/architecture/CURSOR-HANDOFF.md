# Cursor handoff — ZAKYRON next engineering milestone

Target branch: `main`. Fetch the latest head before editing. Never reset or force-push. Use a feature branch and a pull request unless the founder explicitly directs otherwise.

## Verified repository state

- Next.js 16.5.1 / React 19.3.1 application at `apps/web`.
- Public institutional pages and archive-principle pages exist.
- Supabase schema migrations 001–004 are committed under `supabase/migrations`.
- Shared TypeScript database contracts exist at `packages/types/src/database.ts`.
- Public contact Edge Function code exists.
- The browser app does **not** currently contain Supabase Auth SSR dependencies, account routes, or authenticated record CRUD.
- No migration deployment or production archive acceptance is confirmed by this repository state.

## Immediate actions

1. Run `npm ci --prefix apps/web`, then `npm run lint --prefix apps/web`, `npm test --prefix apps/web`, and `npm run build --prefix apps/web`. Fix all failures before new features.
2. Confirm package compatibility. The current lockfile has ESLint 10 with Next's transitive plugins warning that they only declare ESLint <=9 peer support. Do not run a blanket `npm audit fix --force`; inspect advisories and choose compatible versions.
3. Add CI coverage for Supabase migration syntax and policy contract checks. Keep production deployment manual.
4. Review public institutional copy against the live product. Never claim that sign-up, archive contribution, family sharing, research portal, identity verification, death verification, media upload, or admin review are operational until independently tested in the deployed environment.

## Phase A — Authentication boundary

Implement only after the current web CI is green.

- Add compatible `@supabase/ssr` and `@supabase/supabase-js` dependencies through npm.
- Use server-side Supabase clients and secure, HttpOnly, SameSite cookies; no token storage in browser storage.
- Add signup, email verification callback, sign-in, sign-out, and password recovery routes with accessible pending/success/error states.
- Do not reveal whether an email already exists.
- Require verified email for any personal record access.
- Protect server routes and mutations, not just navigation links.
- Use environment variables for the public URL and anon/publishable key; keep service-role credentials in Edge Functions only.
- Add tests for callback URL validation, missing environment variables, unauthenticated route access, and session refresh behaviour.
- Do not deploy or point the code at production until the project owner confirms environment variables and redirect allow-list.

## Phase B — Provisional self-record

- After a verified session, offer an explicit, plain-language explanation before creation.
- Permit only display name/label and optional approximate birth information.
- The database sets owner, random record code, living status, provisional evidence class, and timestamps.
- Never accept client values for owner_user_id, record_code, life_status, evidence_class, archived_at, reviewed_at, or review_outcome.
- Read/write only through authenticated server context plus RLS.
- Explain that the record is self-authored, not legal identity or institutional verification.
- Add cross-user negative tests and prohibited-field write tests.

## Phase C — Private life timeline

- Add, edit, and delete only the signed-in owner's events.
- Preserve day/month/year/approximate/unknown precision without coercing unknown values.
- Events remain private and self-confirmed.
- Never display institutional verification status for self-authored events.
- Include owner isolation tests.

## Phase D — Consent and correction rights

- Keep choices granular: archive preservation, family access, health data, research, media, legacy preservation, legacy remembrance, and any future generated representation.
- Default all optional choices to off.
- Record policy and explanation versions; append withdrawal as a new decision.
- Do not bundle research participation with archive creation.
- Build correction intake separately from adjudication; do not allow a user to self-verify a correction.

## Phase E — Storage (blocked until its threat controls are implemented)

Do not enable direct client storage uploads yet. First implement server-issued upload intent, MIME allow-list, byte limits, checksum, malware scan/quarantine, object-owner validation, retention, and short-lived signed downloads. Never make the bucket public.

## Governance and product boundaries

- No public people search, population directory, family access by relationship alone, open object storage, or default research use of private histories.
- No fabricated population records or sample people that could be mistaken for real individuals.
- A death report remains unverified until a reviewed institutional process exists.
- A generated representation must never be described as consciousness, identity, or survival after death.
- No sensitive archive contribution should be invited until security, privacy, legal, incident-response, backup/restore, and operating controls have been reviewed.

## Release acceptance

- Lint, unit tests, production build, migration checks, and cross-user RLS tests pass.
- CI checks the exact commit proposed for merge.
- Production migration history and schema are verified from a trusted Supabase-linked environment.
- Auth redirects, email delivery, and session protections are tested in the target deployment.
- A restore drill, incident process, threat model review, privacy review, and independent security review are complete before production archive launch.
