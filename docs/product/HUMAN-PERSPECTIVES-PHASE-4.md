# Human Perspectives — Phase 4: proposals and collective understanding

**Branch:** `feature/human-perspectives-proposals`
**Base:** `feature/human-perspectives-lifecycle` at `a7ad8c988c064ece496ee6e5fc6594451f0bee07`
**Status:** Application work in progress; database migration is delegated to Cursor and must be reviewed before use.

## Product objective

Move from individual perspectives to structured, contributor-owned proposals that people can understand, discuss, and develop over time. This is not a voting or popularity system. ZAKYRON does not certify a proposal, claim consensus, or imply institutional endorsement.

## Scope

1. Structured proposal content: problem/opportunity, proposed approach, intended beneficiaries, trade-offs/risks, optional evidence/references, and the feedback requested.
2. Explicit proposal lifecycle: exploring, discussing, researching, testing, concluded, archived. Only the author or a trusted moderator may perform the permitted transitions; every transition is auditable.
3. Public proposal directory that shows only public, published contributions and their structured details.
4. Curated thematic collections assembled by authorized editors/moderators. Collections are editorial selections, not rankings.
5. Related proposals are discovered only through shared controlled topics and human-curated collections. No opaque recommendation, consensus, truth, impact, or popularity score.
6. Clear contributor-submitted and non-endorsement notices.

## Application/database contract for Cursor

Keep `perspective_contributions` as the canonical owner, visibility, and moderation record. Do not create a parallel public proposal identity.

### Suggested tables

- `perspective_proposal_details`: one row per proposal contribution; `contribution_id` primary key/FK, `problem`, `proposed_approach`, `intended_beneficiaries`, `tradeoffs_and_risks`, `evidence_references` (text), `feedback_requested`, `lifecycle_status`, `created_at`, `updated_at`.
- `perspective_thematic_collections`: curated collection metadata; opaque UUID, unique safe slug, title, description, topic, published flag, display order, creator, timestamps.
- `perspective_thematic_collection_items`: collection/contribution join, display order, creator, created_at; unique pair.

### Security requirements

- RLS enabled on all new tables; revoke broad grants first.
- Public reads may return proposal details only when the parent contribution is `visibility='public'` and `moderation_status='published'`, and only when its collection is published.
- Owners may read/edit only their own proposal details. Do not trust client-supplied owner IDs, lifecycle state, reviewer IDs, publication state, or collection editor role.
- Collection writes are restricted to a trusted out-of-band editor/moderator claim; never expose role assignment in the app.
- Proposal lifecycle transitions go through security-definer RPCs with fixed `search_path`, explicit authorization, allowed transition graph, and audit records. No direct client updates to lifecycle state.
- Public content edits continue to trigger the existing human re-review lifecycle.
- No automatic publication, automated consensus, automated truth/impact assessment, or AI-only consequential moderation.
- Keep evidence/reference content plain text in this phase; no uploads or arbitrary embeds.
- Do not define legal retention periods or claim research consent from public proposal publication.

### RPC contract

- `create_own_perspective_proposal(p_title, p_topic, p_public_display_name, p_problem, p_proposed_approach, p_intended_beneficiaries, p_tradeoffs_and_risks, p_evidence_references, p_feedback_requested, p_visibility, p_confirm_public)` — authenticated owner only; creates the base contribution and structured details atomically; private by default; public submissions enter `pending_review` and require the existing publication notice confirmation.
- `update_own_perspective_proposal(p_contribution_id, ...)` — owner only; validates fields, stores a private revision or proposal snapshot, and sends public edits back to `pending_review`.
- `transition_own_perspective_proposal(p_contribution_id, p_next_status)` — owner-only transitions limited to safe author transitions, never moderation or publication.
- `moderate_perspective_proposal_lifecycle(p_contribution_id, p_next_status, p_reason)` — trusted moderator/editor only; records audit metadata.
- Curated collection writes should use restricted moderator RPCs or a server-only path. No direct authenticated table write grants.

Cursor must inspect existing schema and migrations before finalizing names/signatures. If an existing table/function already covers a need, reuse it rather than duplicating it. Add tests for RLS, grants, transition graph, owner isolation, collection authorization, and public visibility.

## UX

- Add a dedicated proposal composer linked from My Contributions and Human Perspectives.
- Explain that public proposals are contributor-submitted and reviewed before publication.
- Make every structured field optional except problem and proposed approach; provide helpful prompts, not policy claims.
- Public directory: recent proposals, lifecycle label, topic, contributor display name, and curated collections. No vote count, likes, ranking, or impact score.
- Detail page: structured sections, status explanation, discussion link, and clear non-endorsement notice.
- Empty/error/loading states must be explicit. Private and pending proposals never appear in public pages or collection queries.

## Validation gates

1. Cursor applies the migration to a disposable Supabase project first and reports exact commands/results.
2. RLS tests cover anonymous, owner, another authenticated user, and moderator/editor.
3. Verify private proposal and pending public proposal are absent from anonymous queries and collections.
4. Verify public edits return to pending review and invalidate public pages.
5. Verify lifecycle transitions reject invalid and forged transitions.
6. Verify collections cannot be edited by ordinary users.
7. Run lint, typecheck, unit tests, production build, and signed-in E2E.
8. Do not apply the migration to production or promote a production deployment until review, backup, and approval.

## Engineering hand-back status

The Phase 4 database migration and proposal read/create/stage-update UI are implemented on the feature branch. The following items remain release gates:

- Run the updated SQL/RLS harness after the lifecycle transition graph and collection publication guards are applied.
- Run lint, typecheck, unit tests, and production build against the final branch tip.
- Complete browser E2E with a proposal owner, a second authenticated account, and a trusted moderator/editor.
- Wire proposal editing, moderator lifecycle controls, and collection management into the application, or explicitly defer them from the Phase 4 release scope.
- Review the final migration and take a production backup before any production application. Do not apply this migration to production as part of the current PR.

The owner lifecycle graph now rejects invalid edges. Published collections may contain only public, published proposal contributions; publishing an existing collection also validates its current items. These guarantees must be confirmed by the disposable database harness before Phase 4 is marked complete.

## Explicitly deferred

Research integration and research-consent ledger, AI translation/classification, attachments, external embeds, proposal voting, popularity ranking, public consensus statements, impact claims, and institutional endorsement.
