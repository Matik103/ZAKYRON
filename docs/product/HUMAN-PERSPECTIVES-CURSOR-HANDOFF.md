# Cursor handoff — Human Perspectives participation completion

## Current branch and objective

Work on `feature/human-perspectives-participation`, based on the current `main` branch. Do not reset, force-push, merge to main, or overwrite the founder's other work.

The immediate gap was that the public feed rendered approved perspectives but the public detail route redirected back to the feed. The existing discussion component and Supabase participation tables/actions were not connected to the public detail journey.

This branch wires:
- Public feed cards to a real detail route.
- A responsive public detail page.
- Published image, video, audio and document attachments in a responsive gallery.
- Authenticated comments and one-level replies using the existing action/schema.
- Private reporting of contributions and comments.
- Contributor-controlled close/reopen discussion controls, with a new migration that enforces the closed state in the database.

## Product requirements — preserve these

Human Perspectives is a structured public contribution and deliberation space, not a social network.

Do not add:
- Likes, reaction totals, follower counts, public view counts, streaks, trending, infinite scroll, direct messages, engagement ranking or public popularity scores.
- Public exposure of email, legal name by default, internal user IDs, private metadata, precise location or research-consent state.
- Automatic consensus, truth, impact or institutional endorsement labels.
- Automatic transfer of contributions into Human Atlas or research datasets.

Keep:
- Private-by-default contributions and explicit public submission.
- Human editorial approval before public publication.
- Separate publication, research, preservation and AI-processing permissions.
- Human-reviewed comments and replies, with one reply level only.
- Report actions for public contributions and comments.
- Author ability to unpublish, edit, delete and close/reopen their discussion.
- Human moderation, reasons, audit history and appeal route.
- Existing programme taxonomy, media attachment storage lifecycle and human-authorship attestation.

## Required remaining implementation

### 1. Verify this branch and finish comment lifecycle
- Inspect the current Supabase schema and RLS from migrations already on main, especially:
  - `20261221000100_programme_platform_foundation.sql`
  - `20261221000200_programme_platform_hardening.sql`
  - `20261221000300_atomic_perspective_appeal_review.sql`
  - `20261226000200_published_perspective_media.sql`
- Add author-facing edit/delete controls for a member's own comments. An edited published comment must return to `pending_review`; an author must never edit another person's comment. Preserve a revision/audit record if the schema supports it; otherwise add a minimal, privacy-conscious revision table and tests.
- Ensure author deletion is scoped by the signed-in user and cannot delete another user's comment.
- Ensure closed discussions reject comments and replies at the database boundary, not only in the UI.

### 2. Complete Phase 4 proposals and collections
Use the existing Human Perspectives blueprint and inspect the abandoned Phase 4 branch/PR #11 as reference only. Do not cherry-pick it blindly; adapt to the current programme-platform schema.

A proposal must support:
- Problem/opportunity.
- Proposed approach.
- Intended beneficiaries.
- Risks/trade-offs.
- Evidence/references.
- Feedback requested.
- Lifecycle: Exploring → Discussing → Researching → Testing → Concluded → Archived.
- Every proposal clearly labelled contributor-submitted, not ZAKYRON-endorsed.
- Transitions validated server-side and recorded in audit history.
- A claim of real-world testing must include evidence/description; never infer a result.

Curated thematic collections:
- Created and managed only by authorized editorial staff.
- Explicitly published/unpublished with audit history.
- Collection membership references published perspectives/proposals only.
- No automatic consensus or opaque algorithmic selection.
- Public collection pages must use responsive cards and remain accessible on mobile and desktop.

### 3. Complete the public participation experience
- Confirm feed → detail → comment → reply → report → moderation → author notice/appeal works end-to-end.
- Show a clear closed/open discussion state.
- Keep pseudonymous public attribution; do not reveal commenter identity or account metadata.
- Add accessible loading, empty, error, validation and success states.
- Ensure the public media gallery is responsive, lazy-loaded, keyboard accessible, no autoplay, and does not crop evidentiary images.
- Keep the interface calm and editorial: generous whitespace, readable line lengths, clear topic/type labels, mobile-first controls and a balanced desktop content width.

### 4. Tests and security
- Add UI tests for feed cards, detail route, comments, replies, closed discussions, report controls and media types.
- Add/extend SQL security tests for:
  - Only published public contributions are readable anonymously.
  - Private, pending, returned, hidden and removed content never leaks.
  - Comments require authentication and a published/open parent contribution.
  - Reply depth is exactly one level.
  - Authors cannot edit/delete other users' comments.
  - Only trusted app_metadata moderators can moderate.
  - Reports remain private to the reporter and authorized moderators.
  - Discussion close/reopen is limited to the owner or moderator.
  - Media is visible only after the parent contribution is published and media is content-checked.
- Test anon, authenticated owner, authenticated non-owner and moderator contexts.
- Do not use user_metadata as a source of moderator authority.

### 5. Required engineering checks and deployment gates
- Run `npm run lint --prefix apps/web`.
- Run `npm test --prefix apps/web`.
- Run `npx tsc --noEmit -p apps/web/tsconfig.json`.
- Run `npm run build --prefix apps/web`.
- Fix failures and rerun the complete suite.
- Use the Vercel preview to inspect at mobile (360–390px) and desktop (1440px) widths; provide screenshots/evidence.
- Inspect the linked Supabase project identity and remote migration history before any database write. Confirm a verified backup. Apply the new discussion-status migration only to the intended project after review; do not reset the database or assume migrations are already applied.
- Do not enable broad public launch until the moderator process, appeal handling, privacy and safety checks are operational.

## Acceptance outcome

Return a concise implementation report with changed files, migration status, test commands/results, preview URL/screenshots, unresolved risks and the exact commit/PR. Keep the PR reviewable and leave main unchanged.
