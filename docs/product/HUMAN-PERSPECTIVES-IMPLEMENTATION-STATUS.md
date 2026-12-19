# Human Perspectives — Implementation Status

**Branch:** `feature/human-perspectives-foundation`
**Status:** Initial code foundation committed for review. The migration is committed but has not been applied to any Supabase project. Production deployment is not verified.

## Implemented in this branch

- Supabase schema for user-owned contributions with types: reflection, question, idea, proposal.
- Private-by-default records and owner-scoped Row Level Security.
- Explicit public submission confirmation, publication notice version, and pending-review state.
- Public feed and detail routes that query only `visibility = public` and `moderation_status = published`.
- Restricted moderation queue guarded by the out-of-band `app_metadata.zakyron_moderator = true` claim.
- Moderation decisions for publish, return, hide and remove.
- Authenticated My Contributions page and composer.
- Human Perspectives link in desktop and mobile header navigation.
- My Contributions link in archive navigation.
- Navigation test updated for the new header item.

## Publication lifecycle

1. A person creates a contribution in their authenticated account.
2. Private is selected by default and inserts a private draft.
3. If the person explicitly selects public and confirms the publication notice, the record enters `pending_review`.
4. Pending submissions are not returned by public feed or detail queries.
5. Only an account with the out-of-band moderator claim can approve and publish.
6. Public routes return only approved published rows.

No public content should appear until the migration is applied and an authorized moderator is operationally appointed. Do not assign the moderator claim to a general user or expose role assignment in the application.

## Not yet implemented

- Editing and deleting contributions in the account UI.
- Unpublish workflow and full permission history ledger.
- Moderation audit event table and independent appeal workflow.
- Comments, replies, reporting, rate limits and block/mute controls.
- Voice recording, transcript handling, image/video attachments.
- Search, topic browse filters, proposals lifecycle UI and research integration.
- Automated RLS/integration tests for all roles and privacy boundaries.
- Accessibility review and responsive visual screenshots.

These are not silently assumed to exist. Continue implementation in gated phases from the full [Human Perspectives Blueprint](./HUMAN-PERSPECTIVES-BLUEPRINT.md) and [Human Memory Stewardship standard](../governance/HUMAN-MEMORY-STEWARDSHIP.md).

## Required pre-launch checks

- Review and apply `supabase/migrations/20261219000100_human_perspectives.sql` to the intended Supabase project only after backup and migration review.
- Run lint, TypeScript checks, unit tests and production build.
- Add integration tests proving private owner isolation, anonymous denial, pending-review denial, and moderator-only publication.
- Confirm that the moderation team and appeal process are staffed before enabling broad public submissions.
- Verify production deployment separately; a GitHub merge does not prove the live website has updated.
