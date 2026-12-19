# Human Perspectives — Implementation Status

**Branch:** `main` contains the Phase 1 foundation. Phase 2 discussion work is on `feature/human-perspectives-discussions`.
**Status:** Phase 1 code is merged. Database application, live RLS verification, and Phase 2 merge remain gated on the rollout checks.

## Implemented

- Supabase schema for user-owned contributions with types: reflection, question, idea, proposal.
- Private-by-default records and owner-scoped Row Level Security.
- Explicit public submission confirmation, publication notice version, and pending-review state.
- Public feed and detail routes that query only `visibility = public` and `moderation_status = published`.
- Restricted moderation queue guarded by the out-of-band `app_metadata.zakyron_moderator = true` claim.
- Moderation decisions for publish, return, hide, restore, and remove.
- Authenticated My Contributions page and composer.
- Human Perspectives link in desktop and mobile header navigation.
- My Contributions link in archive navigation.
- Phase 2 comments, one-level replies, and private abuse reports.

## Publication lifecycle

1. A person creates a contribution in their authenticated account.
2. Private is selected by default and inserts a private draft.
3. If the person explicitly selects public and confirms the publication notice, the record enters `pending_review`.
4. Pending submissions are not returned by public feed or detail queries.
5. Only an account with the out-of-band moderator claim can approve and publish.
6. Public routes return only approved published rows.

No public content should appear until the migration is applied and an authorized moderator is operationally appointed. Do not assign the moderator claim to a general user or expose role assignment in the application.

## Not yet implemented

- Editing contributions in the account UI.
- Unpublish workflow and full permission history ledger.
- Moderation audit event table and independent appeal workflow.
- Voice recording, transcript handling, image/video attachments.
- Search, topic browse filters, proposals lifecycle UI and research integration.
- User blocking/muting and distributed rate limiting.

These are not silently assumed to exist. Continue implementation in gated phases from the full [Human Perspectives Blueprint](./HUMAN-PERSPECTIVES-BLUEPRINT.md) and [Human Memory Stewardship standard](../governance/HUMAN-MEMORY-STEWARDSHIP.md).

## Required pre-launch checks

- Confirm a recoverable backup, then apply the Human Perspectives migrations in order to the intended Supabase project.
- Run lint, TypeScript checks, unit tests and production build.
- Verify private owner isolation, anonymous denial, pending-review denial, report privacy, reply-depth enforcement, and moderator-only publication.
- Confirm that the moderation team and appeal process are staffed before enabling broad public submissions.
- Verify production deployment separately; a GitHub merge does not prove the live website has updated.
