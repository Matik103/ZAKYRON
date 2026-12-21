# ZAKYRON Programme Platform — Implementation Notes

## Scope

This branch establishes the next shared foundation for the ZAKYRON programme experience. It does not claim that every programme is now a complete service.

The programme pillars are Human Voice, Human Memory, Human Life, Humanity and the Planet, Human Knowledge, Human Cooperation, and Human Future. AI-generated public submissions are not accepted. Human authorship is an editorial eligibility rule, and each public contribution requires an explicit contributor attestation plus human review.

## Database foundation

Migration `20261221000100_programme_platform_foundation.sql`:

- Adds a controlled programme/subcategory taxonomy.
- Adds programme classification and human-authorship attestation fields to Human Perspectives contributions.
- Adds a comment table where comments are held for human review before public visibility.
- Limits replies to one level and requires replies to published top-level comments on the same contribution.
- Adds user reporting and moderator-only report access.
- Adds append-only moderator decision events.
- Preserves the existing private-by-default and published-only public visibility model.

## Important limitations and follow-up

- Existing pending public submissions have no attestation and must be reviewed and explicitly attested before publication.
- The migration must be applied to a non-production Supabase environment first, then tested against real RLS roles.
- Comment, report and moderation-event tables need integration tests for owner isolation, anonymous denial, moderator-only access and cascade behaviour.
- UI work is still required for comment composition, comment moderation, report submission, reviewer reasons, appeals, contribution editing/unpublishing, and programme-specific guided forms.
- This branch does not implement automated AI detection. Reviewers decide whether a submission meets the human-authorship requirement.
- This migration does not make any new programme operational by itself.
