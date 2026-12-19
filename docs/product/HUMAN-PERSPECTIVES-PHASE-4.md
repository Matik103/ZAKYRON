# Human Perspectives — Phase 4: proposals and collective understanding

**Branch:** `feature/human-perspectives-proposals`
**PR:** `#11` (keep draft until production migration review and explicit approval)
**Base:** `feature/human-perspectives-lifecycle` at `a7ad8c988c064ece496ee6e5fc6594451f0bee07`
**Status:** Application and database implementation complete for local/disposable verification. Production migration `20261219000600_human_perspectives_proposals.sql` has not been applied.

## Product objective

Move from individual perspectives to structured, contributor-owned proposals that people can understand, discuss, and develop over time. This is not a voting or popularity system. ZAKYRON does not certify a proposal, claim consensus, or imply institutional endorsement.

## Implemented functionality

### Database

Migration: `supabase/migrations/20261219000600_human_perspectives_proposals.sql`

- `perspective_proposal_details` stores structured proposal fields and lifecycle status against the canonical `perspective_contributions` row.
- `perspective_thematic_collections` and `perspective_thematic_collection_items` store editor-curated collections.
- RPCs:
  - `create_own_perspective_proposal` — private by default; public creation requires explicit confirmation and enters `pending_review`.
  - `submit_own_perspective_proposal` — owner-only public submission of a private draft; confirmation required.
  - `update_own_perspective_proposal` — owner-only structured edit; public edits return to `pending_review`.
  - `transition_own_perspective_proposal` — owner lifecycle changes limited to the permitted transition graph.
  - `moderate_perspective_proposal_lifecycle` — trusted moderator/editor lifecycle changes with audit.
  - `save_perspective_thematic_collection`, `add_perspective_thematic_collection_item`, `remove_perspective_thematic_collection_item`.
- `edit_own_perspective` rejects structured proposals and requires the proposal editor.
- Collection items may include only published public proposals.

### Application

- Proposal composer at `/archive/contributions/proposal`. New proposals default to private.
- Owner manage page at `/archive/contributions/proposal/[id]` for view, structured edit, lifecycle, public submission, unpublish, and appeal.
- Explicit public submission requires the publication confirmation checkbox.
- Editing a public proposal returns it to human review and removes it from public pages and published collections.
- Public directory `/perspectives/proposals` and detail `/perspectives/proposals/[id]` show only public published proposals.
- Moderator workspace `/perspectives/moderation` includes proposal publication review and lifecycle controls.
- Collection workspace `/perspectives/moderation/collections` is limited to trusted `app_metadata.zakyron_moderator` or `zakyron_editor` claims. Role assignment is not available in the app.
- Server actions authorize moderator and collection writes before calling the database RPCs. RLS remains the final boundary.

## Verified security guarantees

Verified on a disposable PostgreSQL 17 harness and on isolated local Supabase project `ZAKYRONP4`. Production data was not used.

- Anonymous users cannot read private, pending, or otherwise unpublished proposal details or contributions.
- Anonymous users cannot create proposals.
- Authenticated owners can read and manage only their own proposals.
- A second authenticated user cannot read, edit, submit, or transition another owner's proposal.
- `user_metadata` moderator/editor flags cannot moderate lifecycle or create collections.
- Ordinary authenticated users cannot create collections.
- Direct lifecycle updates are rejected.
- Invalid lifecycle values such as `published`, `ranked`, and `Exploring` are rejected.
- Owner lifecycle edges outside the permitted graph, including `discussing` → `exploring`, are rejected.
- Publishing a collection is rejected if any current item is not an approved public proposal.
- Audit rows cannot be inserted by clients. The internal proposal audit writer and ordinary `record_perspective_audit` calls are rejected for unauthorized users.
- Private and pending proposals cannot be added to collections.
- Unpublished collections and their items are hidden from anonymous readers.
- Public proposal edits return the contribution to `pending_review`, clear publication, and remove the proposal from public details and published collection items.
- Confirmed public submission enters review and stays hidden from anonymous readers until approval.

## Application journeys verified in the browser

Local Next.js at `http://127.0.0.1:3470` against disposable local Supabase `ZAKYRONP4`. Accounts existed only on that local stack.

- Unauthenticated `/archive/contributions/proposal` redirected to `/account/sign-in?next=/archive/contributions/proposal`.
- Unauthenticated `/archive/record` redirected to sign-in with `next`.
- Invalid sign-in showed the generic error `Those details could not be used. Check them and try again.`
- `/account/sign-in?error=expired` and `?error=unavailable` rendered the corresponding notices.
- Account A created a private proposal, edited it, changed lifecycle, and submitted it only after confirmation. Submit without confirmation showed the confirm-public error.
- After the owner lifecycle graph was applied, Account A's manage page offered only permitted next stages. A permitted researching → testing change persisted.
- Private and pending proposals did not appear on the public directory or public detail page.
- Account B received not-found for Account A's proposal manage page, saw an empty My Contributions list, and was redirected from moderation and collections to `/perspectives`.
- The trusted moderator account approved the pending proposal. After approval, the proposal appeared on `/perspectives/proposals` and its public detail page.
- The moderator changed lifecycle from discussing to researching through the moderation UI.
- The moderator created and published collection `water-stewardship` and added the published proposal. The public collection filter showed only that eligible published proposal.
- Account A then edited the published proposal. The manage page showed pending review, and the proposal disappeared from the public directory, public detail page, and published collection filter.

## Tests actually executed

Commands were run from `/Users/ematik/Desktop/ZAKYRON` unless noted.

1. Disposable PostgreSQL migration harness
   - Started throwaway `pgvector/pgvector:pg17`.
   - Applied perspectives migrations `20261219000100` through `20261219000600`.
   - Ran `supabase/tests/human_perspectives_proposals_rls.sql`.
   - Result: `PSQL_EXIT:0`. The harness container was removed afterwards.

2. Local disposable Supabase RLS
   - `psql` against `supabase_db_ZAKYRONP4` with `supabase/tests/human_perspectives_proposals_rls.sql`.
   - Result: `LOCAL_RLS_EXIT:0`.

3. `npm run lint --prefix apps/web`
   - Result: exit 0.

4. `apps/web/node_modules/.bin/tsc --noEmit -p apps/web/tsconfig.json`
   - Result: exit 0.

5. `npm test --prefix apps/web`
   - Result: 10 files, 67 tests, all passed.

6. `npm run build --prefix apps/web`
   - Result: exit 0. Phase 4 routes included `/archive/contributions/proposal/[id]`, `/perspectives/moderation/collections`, `/perspectives/proposals`, and `/perspectives/proposals/[id]`.

7. Browser journeys listed above against the local app and local Supabase.

There is no separate Playwright suite in this repository. Browser verification was executed directly against the local authenticated app.

## Deferred functionality and limitations

These items remain out of Phase 4:

- Research integration and a research-consent ledger.
- AI translation or classification.
- Attachments and external embeds.
- Proposal voting, popularity ranking, public consensus statements, impact claims, and institutional endorsement.
- In-app assignment of moderator or editor roles. Claims remain out-of-band `app_metadata`.
- Automatic publication.

Known limitations of this release:

- The public header still shows **Sign in** even when a session exists. Session authorization itself was verified on the protected pages.
- Local development can log Next.js `Date.now()` prerender warnings on some Perspectives and Archive routes. Production build completed successfully.
- Next.js served the not-found page for unpublished proposal URLs. In local development that response was observed as HTTP 200 with no proposal content.
- Collection editing currently adds only currently published proposals. If a collected proposal later returns to review, it disappears from the public collection until it is published again.
- Phase 4 is not live on production until the reviewed migration is applied and a production deployment is approved.

## Remaining production migration requirements

Do not apply `20261219000600_human_perspectives_proposals.sql` to production without explicit approval.

Before any production migration:

1. Confirm the linked project is ZAKYRON (`knkxdzaglerpytxafmjv`).
2. Inspect remote migration history and schema drift.
3. Take and verify a database backup.
4. Review this migration and the RLS results.
5. Apply the migration only after approval.
6. Keep PR `#11` in draft until that review is complete.
7. Do not merge, promote a production deployment, modify production data, or begin Phase 5 without explicit approval.

## Validation gates

1. Disposable database migration and RLS: complete.
2. Anonymous, owner, second user, and moderator/editor coverage: complete.
3. Private and pending proposals absent from anonymous queries and collections: complete.
4. Public edits return to pending review and leave public pages: complete.
5. Invalid and forged lifecycle transitions rejected: complete.
6. Ordinary users cannot edit collections: complete.
7. Lint, typecheck, unit tests, production build, and signed-in browser journeys: complete.
8. Production migration and production promotion: not started; waiting for review, backup, and approval.
