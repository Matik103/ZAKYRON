import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const phase1 = readFileSync(join(root, "../../supabase/migrations/20261219000100_human_perspectives.sql"), "utf8");
const phase2 = readFileSync(join(root, "../../supabase/migrations/20261219000200_human_perspectives_discussions.sql"), "utf8");
const hardening = readFileSync(join(root, "../../supabase/migrations/20261219000300_human_perspectives_hardening.sql"), "utf8");
const runtime = readFileSync(join(root, "../../supabase/migrations/20261219000400_human_perspectives_policy_runtime.sql"), "utf8");
const lifecycle = readFileSync(join(root, "../../supabase/migrations/20261219000500_human_perspectives_lifecycle.sql"), "utf8");
const proposals = readFileSync(join(root, "../../supabase/migrations/20261219000600_human_perspectives_proposals.sql"), "utf8");
const proposalActions = readFileSync(join(root, "lib/perspectives/proposal-actions.ts"), "utf8");
const proposalDirectory = readFileSync(join(root, "app/perspectives/proposals/page.tsx"), "utf8");
const proposalDetail = readFileSync(join(root, "app/perspectives/proposals/[id]/page.tsx"), "utf8");
const proposalManage = readFileSync(join(root, "app/archive/contributions/proposal/[id]/page.tsx"), "utf8");
const proposalEditor = readFileSync(join(root, "components/proposal-editor.tsx"), "utf8");
const proposalCollections = readFileSync(join(root, "app/perspectives/moderation/collections/page.tsx"), "utf8");
const proposalRlsTest = readFileSync(join(root, "../../supabase/tests/human_perspectives_proposals_rls.sql"), "utf8");
const lifecycleActions = readFileSync(join(root, "lib/perspectives/lifecycle-actions.ts"), "utf8");
const editPage = readFileSync(join(root, "app/archive/contributions/[id]/edit/page.tsx"), "utf8");
const appealsPage = readFileSync(join(root, "app/perspectives/moderation/appeals/page.tsx"), "utf8");
const rlsTest = readFileSync(join(root, "../../supabase/tests/human_perspectives_rls.sql"), "utf8");
const actions = readFileSync(join(root, "lib/perspectives/actions.ts"), "utf8");
const discussion = readFileSync(join(root, "lib/perspectives/discussion-actions.ts"), "utf8");
const feed = readFileSync(join(root, "app/perspectives/page.tsx"), "utf8");
const detail = readFileSync(join(root, "app/perspectives/[id]/page.tsx"), "utf8");
const discussionUi = readFileSync(join(root, "components/perspective-discussion.tsx"), "utf8");
const moderation = readFileSync(join(root, "app/perspectives/moderation/page.tsx"), "utf8");
const contributions = readFileSync(join(root, "app/archive/contributions/page.tsx"), "utf8");

describe("Human Perspectives security contract", () => {
  it("keeps contributions private by default and requires explicit publication confirmation", () => {
    expect(phase1).toContain("visibility text not null default 'private'");
    expect(phase1).toContain("publication_notice_version='human-perspectives-publication-v1'");
    expect(phase1).toContain("publication_confirmed_at is not null");
    expect(actions).toContain('formData.get("confirmPublic") !== "yes"');
    expect(actions).toContain('visibility === "public" ? "pending_review" : "draft"');
  });

  it("lets the public read only approved published contributions", () => {
    expect(phase1).toContain("using(visibility='public' and moderation_status='published')");
    expect(feed).toContain('.eq("visibility", "public")');
    expect(feed).toContain('.eq("moderation_status", "published")');
    expect(detail).toContain('.eq("moderation_status", "published")');
    expect(feed).toContain("Published perspectives could not be loaded.");
  });

  it("scopes private reads to the owner and uses a trusted moderator claim", () => {
    expect(phase1).toContain("owner_user_id=(select auth.uid())");
    expect(phase1).toContain("auth.jwt()->'app_metadata'->>'zakyron_moderator'");
    expect(phase1).not.toContain("user_metadata");
    expect(hardening).toContain("Moderators read all perspectives");
    expect(hardening).toContain("auth.jwt()->'app_metadata'->>'zakyron_moderator'");
    expect(actions).toContain("user?.app_metadata?.zakyron_moderator !== true");
    expect(moderation).toContain("user?.app_metadata?.zakyron_moderator !== true");
  });

  it("prevents authors from publishing, hiding, or restoring their own contributions", () => {
    expect(hardening).toContain("Only a moderator can publish, hide, restore, or remove a contribution");
    expect(hardening).toContain("moderation_status in ('draft','pending_review','returned')");
    expect(hardening).toContain("Owners delete unpublished perspectives");
  });

  it("shows comments only on published contributions and enforces one-level replies in the database", () => {
    expect(phase2).toContain("Discussion is only available on published perspectives");
    expect(phase2).toContain("Replies must target a top-level comment on the same perspective");
    expect(hardening).toContain("Replies must target a visible top-level comment on the same perspective");
    expect(hardening).toContain("parent_row.moderation_status<>'visible'");
    expect(discussionUi).not.toContain("author_user_id");
    expect(discussionUi).toContain("Community member");
  });

  it("keeps reports private and moderator review on the server-side claim", () => {
    expect(phase2).toContain("Reporters can view their reports");
    expect(phase2).toContain("Moderators review reports");
    expect(phase2).toContain("revoke all on public.perspective_comment_reports from public,anon,authenticated");
    expect(hardening).toContain("Only a moderator can review a report");
    expect(hardening).toContain("grant select (id, comment_id, reason, details, status, created_at, reviewed_at)");
    expect(discussion).toContain("user?.app_metadata?.zakyron_moderator !== true");
    expect(discussion).toContain("already-reported");
  });

  it("does not expose account identifiers on public contribution or comment queries", () => {
    expect(feed).not.toContain("owner_user_id");
    expect(detail).not.toContain("owner_user_id");
    expect(discussionUi).not.toContain("author_user_id");
    expect(contributions).toContain("own_perspective_contributions");
    expect(hardening).toContain("grant select (\n  id, contribution_type, title, body, topic, visibility, moderation_status,\n  public_display_name, published_at, created_at\n) on public.perspective_contributions to anon");
    expect(hardening).toContain("grant select (\n  id, perspective_id, parent_comment_id, body, moderation_status, created_at, updated_at\n) on public.perspective_comments to anon");
    expect(runtime).toContain("(select auth.jwt()->'app_metadata'->>'zakyron_moderator')='true'");
    expect(runtime).toContain("set search_path=public");
    expect(rlsTest).toContain("owner cannot self-publish");
    expect(rlsTest).toContain("user_metadata cannot moderate");
    expect(rlsTest).toContain("FAIL nested replies are rejected");
    expect(rlsTest).toContain("FAIL replies to hidden comments are rejected");
  });
  it("keeps contribution edits owner-scoped, versioned, and re-reviewed when public", () => {
    expect(lifecycle).toContain("owner_user_id=auth.uid()");
    expect(lifecycle).toContain("perspective_contribution_revisions");
    expect(lifecycle).toContain("moderation_status=case");
    expect(lifecycle).toContain("when current_row.visibility='public' then 'pending_review'");
    expect(lifecycle).toContain("edit_own_perspective");
    expect(lifecycleActions).toContain('supabase.rpc("edit_own_perspective"');
    expect(editPage).toContain("Saving an edit will immediately remove the current version from public view");
  });

  it("supports immediate unpublishing and private moderation appeals", () => {
    expect(lifecycle).toContain("unpublish_own_perspective");
    expect(lifecycle).toContain("perspective_moderation_appeals");
    expect(lifecycle).toContain("Owners submit appeals for own moderated contributions");
    expect(lifecycle).toContain("Only a moderator can resolve an appeal");
    expect(lifecycleActions).toContain('supabase.rpc("unpublish_own_perspective"');
    expect(lifecycleActions).toContain('supabase.rpc("resolve_perspective_appeal"');
    expect(appealsPage).toContain("Overturn and return to review");
  });

  it("keeps moderation audit writes restricted and append-only from client access", () => {
    expect(lifecycle).toContain("perspective_moderation_audit");
    expect(lifecycle).toContain("revoke all on public.perspective_moderation_audit from public, anon, authenticated");
    expect(lifecycle).toContain("record_perspective_audit");
    expect(lifecycle).toContain("resolve_perspective_appeal");
    expect(actions).toContain('p_target_type: "contribution"');
    expect(discussion).toContain('p_target_type: "comment"');
    expect(discussion).toContain('p_target_type: "report"');
  });

  it("creates proposals privately by default and keeps public reads on published parents", () => {
    expect(proposals).toContain("create_own_perspective_proposal");
    expect(proposals).toContain("Public proposals require explicit publication confirmation");
    expect(proposals).toContain("p.visibility = 'public'");
    expect(proposals).toContain("p.moderation_status = 'published'");
    expect(proposalActions).toContain('supabase.rpc("create_own_perspective_proposal"');
    expect(proposalActions).toContain('p_confirm_public: visibility === "public"');
    expect(proposalDirectory).toContain('.eq("moderation_status", "published")');
    expect(proposalDetail).toContain('.eq("moderation_status", "published")');
    expect(proposalDirectory).not.toContain("owner_user_id");
    expect(proposalDetail).not.toContain("owner_user_id");
  });

  it("keeps proposal lifecycle and collection writes behind authorized functions", () => {
    expect(proposals).toContain("transition_own_perspective_proposal");
    expect(proposals).toContain("moderate_perspective_proposal_lifecycle");
    expect(proposals).toContain("Proposal lifecycle changes must use the authorized transition functions");
    expect(proposals).toContain("save_perspective_thematic_collection");
    expect(proposals).toContain("Editor authorization required");
    expect(proposals).toContain("revoke all on public.perspective_thematic_collections from public, anon, authenticated");
    expect(proposalActions).toContain('supabase.rpc("transition_own_perspective_proposal"');
    expect(proposalActions).toContain('supabase.rpc("update_own_perspective_proposal"');
    expect(proposalActions).toContain('supabase.rpc("submit_own_perspective_proposal"');
    expect(proposalActions).toContain('supabase.rpc("moderate_perspective_proposal_lifecycle"');
    expect(proposalActions).toContain('supabase.rpc("save_perspective_thematic_collection"');
    expect(proposalActions).toContain("zakyron_editor");
    expect(proposalEditor).toContain("Saving an edit will immediately remove the current version from public view");
    expect(proposalManage).toContain("Submit for public review");
    expect(proposalCollections).toContain("zakyron_editor");
    expect(moderation).toContain("moderateProposalLifecycle");
    expect(proposals).toContain("submit_own_perspective_proposal");
    expect(proposals).toContain("Collections may include only published public proposals");
    expect(proposals).toContain("Lifecycle transition from % to % is not permitted for proposal owners");
    expect(proposals).toContain("A collection can be published only when every item is an approved public proposal");
    expect(proposalRlsTest).toContain("FAIL invalid lifecycle edge discussing -> exploring was accepted");
    expect(proposals).toContain("Use the proposal editor for structured proposals");
    expect(proposalRlsTest).toContain("FAIL ordinary user created a collection");
    expect(proposalRlsTest).toContain("FAIL public proposal edit did not return to review");
    expect(proposalRlsTest).toContain("FAIL user_metadata moderated a proposal lifecycle");
    expect(proposalRlsTest).toContain("FAIL owner inserted an audit record directly");
    expect(proposalRlsTest).toContain("FAIL editor added a private proposal to a collection");
    expect(proposalRlsTest).toContain("FAIL newly submitted proposal appeared publicly before approval");
  });

});