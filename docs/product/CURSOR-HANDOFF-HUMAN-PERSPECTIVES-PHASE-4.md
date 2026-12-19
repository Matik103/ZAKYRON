# Cursor handoff — Human Perspectives Phase 4 database work

Cursor: please work on the existing branch `feature/human-perspectives-proposals`. The Phase 4 UI and server actions are already committed there. Your task is the database/migration and security-contract portion only.

Read first:
- `docs/product/HUMAN-PERSPECTIVES-BLUEPRINT.md`, especially Phase 4 — Proposals and collective understanding.
- `docs/product/HUMAN-PERSPECTIVES-PHASE-4.md`.
- Existing Phase 1–3 migrations, especially `20261219000500_human_perspectives_lifecycle.sql`.
- Existing proposal UI/actions in `apps/web/app/perspectives/proposals/`, `apps/web/app/archive/contributions/proposal/`, `apps/web/components/proposal-composer.tsx`, and `apps/web/lib/perspectives/proposal-actions.ts`.

## Required work

1. Inspect the live repository schema and all earlier migrations. Reuse existing structures where safe; do not duplicate contribution identity or moderation state.
2. Add a new ordered migration after Phase 3 for:
   - `perspective_proposal_details` (one-to-one with `perspective_contributions`);
   - `perspective_thematic_collections`;
   - `perspective_thematic_collection_items`.
3. Implement the RPC signatures and behavior documented in Phase 4:
   - `create_own_perspective_proposal`
   - `update_own_perspective_proposal`
   - `transition_own_perspective_proposal`
   - `moderate_perspective_proposal_lifecycle`
   If a safer existing naming or design is necessary, update the application actions and docs consistently.
4. Enforce private-by-default creation, explicit public confirmation, atomic creation of the base contribution plus proposal details, owner-scoped reads/writes, and public reads only for public + published parent contributions.
5. Lifecycle transitions must use an explicit allowed transition graph. Author status is self-reported and must not imply validation or endorsement. Moderator actions must be separately authorized and audited.
6. Collection editing is moderator/editor-only via trusted out-of-band authorization. Do not expose role assignment. Public collections must contain only approved public proposal contributions.
7. Enable RLS, revoke broad grants, grant only required access, use fixed `search_path` on security-definer functions, and prevent forged owner/reviewer/creator/status fields.
8. Add SQL/RLS tests for anonymous, owner, second user, moderator/editor, pending/private visibility, invalid transitions, and collection write access.
9. Run migration against a disposable Supabase project first. Do not apply to production. Do not use real user data.
10. Run the repository checks (lint, typecheck, unit/security tests, production build) and report exact command output and any unresolved schema assumptions.

## Acceptance / hand-back

- Migration is committed to this same branch.
- All RPC signatures match the server actions, or application actions are updated to match.
- Public directory and detail pages never return private/pending proposals.
- Collection writes fail for ordinary authenticated users.
- Public edits return to human review.
- No research integration, AI classification/translation, voting, popularity ranking, or consensus/impact claims are added.
- Leave the PR draft until database review and all validation gates pass.

Do not apply the migration to production or promote a production deployment.
