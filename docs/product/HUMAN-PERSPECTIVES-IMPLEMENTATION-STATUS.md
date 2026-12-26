# Human Perspectives — Implementation Status

**Current integration branch:** `main` plus the participation work on `feature/human-perspectives-participation`.  
**Product position:** A moderated, public contribution and deliberation space — not a social network.

## Existing foundation on main

- Account-owned contributions with private-by-default visibility.
- Explicit public submission confirmation and human-authorship attestation.
- Human review before publication.
- Public feed with programme/type filters, search and pagination.
- My Contributions management, moderation queue, audit events and appeals.
- Programme taxonomy and evidence/context fields.
- Private media attachment lifecycle and public media access only after the parent contribution is published and the attachment is content-checked.
- Supabase migrations for authenticated comments, one-level replies, private reports, rate limits, moderation audit and appeal review.

## Participation work in this branch

- Public feed cards link to a real public detail page instead of leaving the visitor on a static feed.
- Public detail displays approved text and approved media.
- Detail page connects the existing authenticated discussion component to published comments and one-level replies.
- Members can report contributions and comments through the existing private report workflow.
- The contributor can close or reopen responses while keeping the published perspective and approved discussion readable.
- Database migration enforces the discussion-open rule, so a crafted request cannot bypass a closed discussion.
- Feed cards and media galleries are responsive and use editorial presentation rather than social-network engagement patterns.

## Product rules

No likes, reaction counts, follower graphs, public view counts, direct messages, streaks, infinite scrolling, trending feed or popularity ranking. Do not infer consensus or ZAKYRON endorsement. Do not expose private account identity or metadata.

Research use, AI processing, preservation and publication remain distinct permissions. Public visibility does not imply research consent.

## Remaining work before production readiness

- Author-facing edit/delete controls for comments, with edits re-entering human review.
- Finish Phase 4 structured proposal lifecycle and curated thematic collections, adapting prior Phase 4 work to the current programme platform rather than blindly cherry-picking it.
- End-to-end UI, SQL/RLS and media-security tests across anonymous, owner, non-owner and moderator contexts.
- Responsive visual review at mobile and desktop widths.
- Verify the remote Supabase project and migration history, take a verified backup, and apply the new discussion-status migration only after review.
- Verify the production deployment separately; a GitHub commit or preview deployment does not establish production readiness.

## Launch gate

Do not describe the entire Human Perspectives experience as fully launched until the detail, participation, moderation, appeals, privacy and media paths have passed their tests and the moderation operation is staffed.
