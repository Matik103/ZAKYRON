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

## Shared foundation

Migrations:

- `20261221000100_programme_platform_foundation.sql` establishes the 47-subcategory taxonomy, authorship fields, comments, reports and the first moderation audit trigger.
- `20261221000200_programme_platform_hardening.sql` closes the remaining permission, publication, appeal, rate-limit and privacy gaps.

The application uses one taxonomy in `apps/web/lib/programmes/taxonomy.ts`. Programme pages, Human Perspectives discovery, the composer and server validation all read that same list.

## What the platform now supports

- Public discovery with programme and subcategory filters, search, pagination and newest/oldest sorting.
- Programme landing pages and subcategory pages that show only approved public contributions.
- Progressive contribution fields for sources, evidence kind, geographic context, references, rights, uncertainty, institutional context and time horizon.
- Contributor edit, delete, unpublish, resubmission and legacy re-attestation.
- Reviewed comments and one-level replies.
- Comment and contribution reporting.
- Moderator review of contributions, comments, reports and appeals, with required reasons and append-only history.
- Contributor-visible status, review notes, moderation history and appeal outcomes.

Private remains the default. Supporting media stays in the private archive bucket and is not published merely because a contribution is approved.

## Deployment gates

- Apply these migrations to a disposable or non-production Supabase project first.
- Run `supabase/tests/programme_platform_contract.sql` and `supabase/tests/programme_platform_rls.sql`.
- Do not apply unvalidated migrations to production.
- Do not treat this branch as production-ready until preview, RLS and editorial review have been verified.
- Existing public pending submissions that predate the attestation fields must not be published until the contributor re-attests.
