# ZAKYRON Programme Platform — Implementation Notes

## Product direction

ZAKYRON's programme pillars are:

1. Human Voice
2. Human Memory
3. Human Life
4. Humanity and the Planet
5. Human Knowledge
6. Human Cooperation
7. Human Future

Human Truth is not a separate programme or AI-content detection product. ZAKYRON does not publish AI-generated submissions. Public contributions require an explicit human-authorship attestation and human editorial review. No automated AI detector is introduced, and a detector must never be treated as the sole basis for an editorial decision.

## Foundation added in this branch

Migration `20261221000100_programme_platform_foundation.sql`:

- Establishes a controlled 47-subcategory taxonomy across the seven programme pillars.
- Adds programme classification and explicit human-authorship attestation to Human Perspectives contributions.
- Adds a moderated comment foundation, with replies limited to one level.
- Adds user reporting and moderator-only report access.
- Adds an append-only moderation decision log written by a database trigger in the same transaction as a moderation status change.
- Requires a reason for each contribution moderation decision in the current server action.
- Preserves private-by-default and published-only public visibility.

The composer now collects programme and subcategory information and requires the human-authorship attestation for public submissions. Public feed, detail and moderation surfaces show the programme classification.

## Important implementation and deployment gates

- Apply the migration to a disposable/non-production Supabase project first.
- Run the structural SQL contract check in `supabase/tests/programme_platform_contract.sql`.
- Add role-based integration tests for owner, anonymous, ordinary authenticated user and moderator.
- Confirm the Supabase migration is applied before deploying UI code that selects the new columns.
- Existing public pending submissions predate the attestation fields. They must not be published until the contributor makes the attestation; review and handle these records individually.
- Review media lifecycle carefully: a public contribution must not expose private source media by implication.
- Comment/report/moderation-event tables currently have database foundations; their complete user and moderator interfaces are not yet implemented.
- Contribution edit/unpublish, comment/report UI, appeal workflow, structured programme-specific forms, public search, pagination, accessibility review and E2E coverage remain follow-up work.
- The migration does not make Planet, Knowledge, Cooperation or Future programmes operational by itself.

## Cursor intervention requested

Cursor should take the remaining work from this branch and complete the product surfaces, tests and deployment validation. Keep all work on `feature/zakyron-programme-platform`. Do not deploy, apply production migrations, or claim production readiness without explicit verification.
