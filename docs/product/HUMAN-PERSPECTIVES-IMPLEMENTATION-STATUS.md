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
- Authors can edit or delete only their own comments. An edited published comment returns to human review and a private revision is kept. Comment author identifiers stay private to the author lookup and moderation boundary.
- Structured proposals store problem, approach, beneficiaries, risks, evidence and requested feedback, with a validated lifecycle and a contributor-submitted label.
- Staff can curate thematic collections of published perspectives and proposals, then publish or unpublish them with audit history.
- Feed cards, proposal pages, collection pages and media galleries use editorial presentation rather than social-network engagement patterns.

## Product rules

No likes, reaction counts, follower graphs, public view counts, direct messages, streaks, infinite scrolling, trending feed or popularity ranking. Do not infer consensus or ZAKYRON endorsement. Do not expose private account identity or metadata.

Research use, AI processing, preservation and publication remain distinct permissions. Public visibility does not imply research consent.

## Remaining work before production readiness

- Verify a recoverable backup of the linked Supabase project, then apply the unapplied participation migrations.
- Review the Vercel preview after those migrations exist on the preview database; collection and proposal pages need the new schema.
- Verify the production deployment separately; a GitHub commit or preview deployment does not establish production readiness.
- Staff the moderator process, appeal handling, privacy and safety checks before any broad public launch.

## Launch gate

Do not describe the entire Human Perspectives experience as fully launched until the detail, participation, moderation, appeals, privacy and media paths have passed their tests and the moderation operation is staffed.
