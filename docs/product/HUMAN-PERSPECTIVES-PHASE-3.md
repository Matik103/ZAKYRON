# Human Perspectives — Phase 3: lifecycle and accountability

**Branch:** `feature/human-perspectives-lifecycle`  
**Depends on:** Phase 2 branch `feature/human-perspectives-discussions` at `be571fa614ae4f99926f7e901749523410a9c485`  
**Status:** Implementation branch; not merged or deployed.

## Scope

Phase 3 adds contributor control and moderation accountability without turning Human Perspectives into an engagement-driven social network.

### Contribution lifecycle
- Edit an owned contribution through a guarded database function; never accept ownership or moderation fields from the client.
- Store a private revision snapshot before each edit.
- Editing a public contribution removes it from public queries and returns it to pending human review.
- Allow an owner to unpublish an eligible public or pending contribution immediately; it becomes private and is removed from public feed/detail queries.
- Do not permit authors to edit content while hidden or removed; provide an appeal route instead.

### Appeals and accountability
- Allow owners to appeal returned, hidden, or removed contributions.
- Keep appeal reasons and reviewer notes private to the appellant and authorized moderators.
- Require moderator resolution to record the trusted reviewer and timestamp.
- Add a restricted moderation audit table. It stores action metadata only, not copies of contribution bodies or report details.
- Keep audit writes behind a moderator-authorized database function; do not grant direct client insert/update/delete.

## Migration

`20261219000500_human_perspectives_lifecycle.sql` adds:
- `perspective_contribution_revisions`
- `perspective_moderation_appeals`
- `perspective_moderation_audit`
- Guarded RPCs for editing and unpublishing owned contributions
- RLS and trigger protections for appeal ownership and moderator resolution

Apply only after reviewing the SQL against the actual production schema and taking a recoverable backup. This migration has **not** been applied to production.

## Explicitly deferred
- Comment edit/delete UI and comment revision history.
- Distributed rate limiting and bot challenge.
- Moderator staffing, appeal staffing and escalation coverage.
- Retention periods, legal wording and public search indexing decisions.
- Media, transcript, AI processing, and research consent systems.

## Required validation before merge
1. Apply migration in a disposable Supabase project first.
2. Test private owner edit, public edit -> pending review, unpublish, revision visibility, appeal creation, and moderator appeal resolution.
3. Confirm authenticated users cannot forge owner/author/reviewer identifiers or directly write audit rows.
4. Run signed-in E2E with at least two ordinary users and one explicitly appointed moderator.
5. Run lint, typecheck, unit tests, production build, RLS harness and repository hygiene.
6. Confirm Vercel preview is Ready. Do not merge into `main` or apply the migration to production until all gates pass.

## Safety invariants
- Private by default.
- Public edits are re-reviewed by a person.
- Unpublish removes content from public queries immediately.
- Appeal and moderation records are private.
- No client can grant itself moderator status or alter ownership.
- No AI-only consequential moderation.
