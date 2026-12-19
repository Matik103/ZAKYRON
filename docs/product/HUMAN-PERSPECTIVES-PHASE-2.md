# Human Perspectives — Phase 2: Discussions and safety reports

**Branch:** `feature/human-perspectives-discussions`
**Status:** Implemented in a review branch. Database migration is committed but not applied. Production availability is not verified.

## Added

- Authenticated comments on approved public perspectives.
- One-level replies, with database trigger enforcement that prevents nested replies and cross-perspective parent references.
- Public display does not expose account IDs or email addresses; commenters are presented as “Community member”.
- Comment submission validation and a five-comments-per-minute application-level limit.
- User reports for harassment, hate/discrimination, private information, spam, threats/violence and other concerns.
- Unique report per user/comment.
- Restricted moderator report queue and comment moderation controls.
- RLS policies for public visibility, authenticated participation, report privacy and moderator-only review.

## Safety and privacy boundaries

- Discussion is available only on published public contributions.
- Only authenticated users can comment or report.
- Reports are visible to their reporter and authorized moderators; anonymous users cannot read or submit reports.
- Public comments do not reveal commenter account identifiers.
- Replies are limited to one level by a database trigger.
- No likes, follower counts, direct messages, public profiles or engagement ranking.
- The five-per-minute limit is an application-level control, not a substitute for an edge/WAF-level abuse control.
- Moderator role remains out-of-band: `app_metadata.zakyron_moderator = true`.

## Not included

- Full edit/delete UI for comments.
- User blocking/muting, moderator appeal flow, audit event ledger and automated spam detection.
- Attachment/audio/video discussion.
- Distributed rate limiting and bot challenge.
- Comprehensive RLS integration tests against a live Supabase project.

## Required before enabling discussion in production

1. Review and apply `supabase/migrations/20261219000200_human_perspectives_discussions.sql` after confirming Phase 1 migration is applied.
2. Run CI and review the generated schema/trigger behavior.
3. Confirm moderator staffing and incident response workflow.
4. Add live Supabase tests for anonymous reads, authenticated writes, cross-user report isolation, reply depth and moderator-only actions.
5. Confirm deployment separately; merging a PR is not proof that the live domain is serving the release.
