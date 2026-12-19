# Human Perspectives — Phase 2: Discussions and safety reports

**Branch:** `feature/human-perspectives-discussions`
**Status:** Application and migrations are prepared for review. Production discussion stays closed until the Phase 1 and Phase 2 migrations, plus the hardening migration, are applied and verified.

## Added

- Authenticated comments on approved public perspectives.
- One-level replies, with database trigger enforcement that prevents nested replies, cross-perspective parent references, and replies to hidden comments.
- Public display does not expose account IDs or email addresses; commenters are presented as “Community member”.
- Comment submission validation and a five-comments-per-minute application-level limit.
- User reports for harassment, hate/discrimination, private information, spam, threats/violence and other concerns.
- Unique report per user/comment.
- Restricted moderator report queue and comment moderation controls.
- RLS policies for public visibility, authenticated participation, report privacy and moderator-only review.
- Moderator read access for pending, hidden, and reported items, using `app_metadata.zakyron_moderator`.

## Safety and privacy boundaries

- Discussion is available only on published public contributions.
- Only authenticated users can comment or report.
- Reports are visible to their reporter and authorized moderators; anonymous users cannot read or submit reports.
- Public comments do not reveal commenter account identifiers.
- Replies are limited to one level by a database trigger.
- Authors cannot publish, hide, restore, or remove contributions through client-controlled metadata.
- No likes, follower counts, direct messages, public profiles or engagement ranking.
- The five-per-minute limit is an application-level control, not a substitute for an edge/WAF-level abuse control.
- Moderator role remains out-of-band: `app_metadata.zakyron_moderator = true`.

## Not included

- Full edit/delete UI for comments.
- User blocking/muting, moderator appeal flow, audit event ledger and automated spam detection.
- Attachment/audio/video discussion.
- Distributed rate limiting and bot challenge.

## Required before enabling discussion in production

1. Confirm a recoverable backup of the intended Supabase project.
2. Apply `20261219000100_human_perspectives.sql`, then `20261219000200_human_perspectives_discussions.sql`, then `20261219000300_human_perspectives_hardening.sql`.
3. Verify RLS for anonymous, owner, cross-account, and moderator access.
4. Confirm moderator staffing and incident response workflow.
5. Confirm deployment separately; merging a PR is not proof that the live domain is serving the release.
