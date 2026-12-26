import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const foundation = readFileSync(join(root, "../../supabase/migrations/20261212000100_zakyron_foundation.sql"), "utf8");
const migration = readFileSync(join(root, "../../supabase/migrations/20261212000300_audit_and_owner_write_controls.sql"), "utf8");
const auditFix = readFileSync(join(root, "../../supabase/migrations/20261212000400_audit_delete_fix.sql"), "utf8");
const ownerBoundaries = readFileSync(join(root, "../../supabase/migrations/20261212000500_owner_record_boundaries.sql"), "utf8");
const tableGrants = readFileSync(join(root, "../../supabase/migrations/20261212000600_authenticated_table_grants.sql"), "utf8");
const contactInsert = readFileSync(join(root, "../../supabase/migrations/20261212000700_contact_service_insert.sql"), "utf8");
const accountAcceptance = readFileSync(join(root, "../../supabase/migrations/20261212000800_account_profile_and_legal_acceptance.sql"), "utf8");
const rightsRequests = readFileSync(join(root, "../../supabase/migrations/20261219000700_archive_rights_requests.sql"), "utf8");
const mediaAttachments = readFileSync(join(root, "../../supabase/migrations/20261219000800_archive_media_attachments.sql"), "utf8");
const mediaLifecycle = readFileSync(join(root, "../../supabase/migrations/20261219000900_archive_media_storage_lifecycle.sql"), "utf8");
const recordLock = readFileSync(join(root, "../../supabase/migrations/20261220000100_record_lock_and_private_family_notes.sql"), "utf8");
const programmeFoundation = readFileSync(join(root, "../../supabase/migrations/20261221000100_programme_platform_foundation.sql"), "utf8");
const programmeHardening = readFileSync(join(root, "../../supabase/migrations/20261221000200_programme_platform_hardening.sql"), "utf8");
const programmeFixes = readFileSync(join(root, "../../supabase/migrations/20261225000100_programme_platform_e2e_fixes.sql"), "utf8");
const adminStaff = readFileSync(join(root, "../../supabase/migrations/20261225000200_admin_staff_review.sql"), "utf8");
const staffAuthorship = readFileSync(join(root, "../../supabase/migrations/20261226000100_staff_authorship_review.sql"), "utf8");
const publishedMedia = readFileSync(join(root, "../../supabase/migrations/20261226000200_published_perspective_media.sql"), "utf8");
const discussionControls = readFileSync(join(root, "../../supabase/migrations/20261226000400_perspective_discussion_controls.sql"), "utf8");
const commentLifecycle = readFileSync(join(root, "../../supabase/migrations/20261226000500_perspective_comment_lifecycle.sql"), "utf8");
const proposalsCollections = readFileSync(join(root, "../../supabase/migrations/20261226000600_perspective_proposals_collections.sql"), "utf8");
const discussionWrites = readFileSync(join(root, "../../supabase/migrations/20261226000700_perspective_discussion_status_writes.sql"), "utf8");
const authenticatedComments = readFileSync(join(root, "../../supabase/migrations/20261226000800_authenticated_perspective_comments.sql"), "utf8");
const legacyRelease = readFileSync(join(root, "../../supabase/migrations/20261227000100_legacy_continuity_release.sql"), "utf8");
const legacyHardening = readFileSync(join(root, "../../supabase/migrations/20261227000200_legacy_continuity_hardening.sql"), "utf8");
const legacyConsent = readFileSync(join(root, "../../supabase/migrations/20261227000300_legacy_latest_consent.sql"), "utf8");
const consentClock = readFileSync(join(root, "../../supabase/migrations/20261227000400_consent_decided_at_clock.sql"), "utf8");
const legacySchedule = readFileSync(join(root, "../../supabase/migrations/20261227000500_legacy_release_schedule.sql"), "utf8");
const types = readFileSync(join(root, "../../packages/types/src/database.ts"), "utf8");

describe("ZAKYRON database security contract", () => {
  it("creates metadata-only audit events", () => {
    expect(migration).toContain("record_audit_events");
    expect(migration).toContain("write_record_audit_event");
    expect(migration).not.toMatch(/old\.(description|message|context)|new\.(description|message|context)/i);
  });

  it("blocks self-asserted verification when a record is created", () => {
    expect(migration).toContain("protect_record_insert_fields");
    expect(migration).toContain("new.evidence_class <> 'provisional'");
    expect(migration).toContain("new.life_status <> 'living'");
  });

  it("keeps owner-authored timeline events private and self-confirmed", () => {
    expect(migration).toContain("evidence_class = 'self_confirmed'");
    expect(migration).toContain("visibility = 'private'");
    expect(migration).toContain("created_by = (select auth.uid())");
  });

  it("keeps archive metadata private before sharing is implemented", () => {
    expect(migration).toContain("visibility = 'private'");
    expect(foundation).toContain("'human-archive-private', 'human-archive-private', false");
  });

  it("handles human record audit deletion without referencing a missing column", () => {
    expect(auditFix).toContain("if TG_TABLE_NAME = 'human_records' then v_record_id := old.id");
  });

  it("keeps one record per owner and refuses a self-granted likeness", () => {
    expect(ownerBoundaries).toContain("human_records_one_owner_idx");
    expect(ownerBoundaries).toContain("protect_record_identity_fields");
    expect(ownerBoundaries).toContain("birth_date_precision <> 'unknown' or birth_date is null");
    expect(ownerBoundaries).toContain("purpose <> 'legacy_interact' or decision = 'withdrawn'");
  });

  it("grants signed-in owners only the private archive statements", () => {
    expect(tableGrants).toContain("grant select, insert, update on public.human_records to authenticated");
    expect(tableGrants).toContain("grant select, insert on public.consent_grants to authenticated");
    expect(tableGrants).toContain("revoke all on public.archive_items from anon, authenticated");
  });

  it("records terms at registration and does not infer optional consent", () => {
    expect(accountAcceptance).toContain("terms_of_use");
    expect(accountAcceptance).toContain("privacy_accepted");
    expect(accountAcceptance).not.toContain("insert into public.human_records");
    expect(accountAcceptance).toContain("Account status cannot be set");
    expect(accountAcceptance).toContain("revoke all on public.user_consents from anon");
  });

  it("lets only the service role store contact inquiries", () => {
    expect(contactInsert).toContain("grant insert on public.contact_inquiries to service_role");
    expect(foundation).toContain("revoke all on public.contact_inquiries from anon, authenticated");
  });

  it("records deletion requests without letting the owner complete them", () => {
    expect(rightsRequests).toContain("archive_rights_requests");
    expect(rightsRequests).toContain("request_type = 'deletion'");
    expect(rightsRequests).toContain("status = 'submitted'");
    expect(rightsRequests).toContain("revoke all on public.archive_rights_requests from anon, authenticated");
    expect(rightsRequests).toContain("archive_rights_one_open_deletion_idx");
  });

  it("excludes privileged verification fields from client create types", () => {
    expect(types).toContain('"display_name" | "birth_date" | "birth_date_precision" | "birth_place_label"');
    expect(types).not.toContain("export type CreateHumanRecordInput = HumanRecord");
  });

  it("keeps submitted media private and scoped to the authenticated owner", () => {
    expect(mediaAttachments).toContain("set public = false");
    expect(mediaAttachments).toContain("file_size_limit = 52428800");
    expect(mediaAttachments).toContain("create policy \"Archive media owner uploads\"");
    expect(mediaAttachments).toContain("(storage.foldername(name))[1] = (select auth.uid())::text");
    expect(mediaAttachments).toContain("create policy \"Owners attach media to their own archive submissions\"");
    expect(mediaAttachments).toContain("parent_type = 'death_report'");
    expect(mediaAttachments).toContain("parent_type = 'perspective_contribution'");
    expect(mediaAttachments).toContain("parent_type = 'correction_request'");
    expect(mediaAttachments).toContain("create policy \"Atlas reviewers read submitted evidence media metadata\"");
    expect(mediaAttachments).toContain("create policy \"Perspective moderators read submitted media metadata\"");
    expect(mediaAttachments).toContain("create policy \"Archive reviewers read submitted media\"");
    expect(mediaAttachments).toContain("create policy \"Moderators read public perspective submissions\"");
    expect(mediaAttachments).toContain("revoke all on public.archive_media_attachments from public, anon, authenticated");
    expect(mediaAttachments).toContain("grant select, insert, delete on public.archive_media_attachments to authenticated");
    expect(mediaAttachments).toContain("returns uuid");
    expect(mediaAttachments).toContain("submit_death_report_with_media");
  });

  it("provisions private media storage and lifecycle cleanup", () => {
    expect(mediaLifecycle).toContain("insert into storage.buckets");
    expect(mediaLifecycle).toContain("on conflict (id) do update");
    expect(mediaLifecycle).toContain("checksum_sha256");
    expect(mediaLifecycle).toContain("scan_status = 'content_checked'");
    expect(mediaLifecycle).toContain("Archive media owner updates");
    expect(mediaLifecycle).toContain("purge_owner_archive_media");
    expect(mediaLifecycle).toContain("cleanup_abandoned_archive_media");
    expect(mediaLifecycle).toContain("using (false)");
    expect(types).toContain("checksum_sha256");
    expect(types).toContain("scan_status");
  });

  it("locks saved human records and keeps family notes private to the owner", () => {
    expect(recordLock).toContain("revoke update on public.human_records from authenticated");
    expect(recordLock).toContain("A saved human record can only be changed by contacting the archive");
    expect(recordLock).toContain("current_user in ('authenticated', 'anon')");
    expect(recordLock).toContain("grant select, insert, delete on public.record_relationships to authenticated");
    expect(recordLock).toContain("related_person_label");
    expect(recordLock).not.toContain("grant select on public.record_relationships to anon");
  });

  it("keeps programme taxonomy, comments and reports behind explicit publication rules", () => {
    expect(programmeFoundation).toContain("create table if not exists public.programme_categories");
    expect(programmeFoundation).toContain("perspective_public_human_authorship_check");
    expect(programmeHardening).toContain("enable row level security");
    expect(programmeHardening).toContain("Anonymous readers may see published text, never owner identifiers");
    expect(programmeHardening).toContain("Reports can target only published contributions");
    expect(programmeHardening).toContain("Replies must stay on the same published contribution and one level deep");
    expect(programmeHardening).toContain("Moderation events are append-only");
    expect(programmeHardening).toContain("Legacy submissions cannot be published without human-authorship re-attestation");
    expect(staffAuthorship).toContain("Authorship confirmation is recorded by staff review");
    expect(staffAuthorship).toContain("moderation_status <> 'published'");
    expect(staffAuthorship).not.toContain("human_authorship_attested = true\n      and authorship_notice_version");
    expect(publishedMedia).toContain("published_perspective_media");
    expect(publishedMedia).toContain("p.moderation_status = 'published'");
    expect(publishedMedia).toContain("Public readers read published perspective media");
    expect(publishedMedia).not.toContain("grant select on public.archive_media_attachments to anon");
    expect(programmeHardening).not.toContain("grant insert on public.perspective_moderation_events to authenticated");
    expect(programmeFixes).toContain("visibility = 'private' and moderation_status = 'draft'");
    expect(programmeFixes).toContain("public_display_name, published_at, visibility, moderation_status");
    expect(programmeFixes).toContain("Owners delete own perspectives");
    expect(programmeFixes).toContain("on delete set null");
  });

  it("creates invite-only staff accounts and keeps private records closed to administrators", () => {
    expect(adminStaff).toContain("create table if not exists public.staff_accounts");
    expect(adminStaff).toContain("status in ('invited', 'active', 'disabled')");
    expect(adminStaff).toContain("bootstrap_staff_admin");
    expect(adminStaff).toContain("activate_own_staff_account");
    expect(adminStaff).toContain("Staff admins read correction requests");
    expect(adminStaff).toContain("Staff admins read contact inquiries");
    expect(adminStaff).toContain("admin_correction_queue");
    expect(adminStaff).toContain("revoke all on public.staff_accounts from public, anon, authenticated");
    expect(adminStaff).not.toContain("grant select on public.human_records to authenticated");
  });

  it("keeps discussion closure, comment revisions, proposals and collections behind publication rules", () => {
    expect(discussionControls).toContain("This discussion is closed to new responses");
    expect(discussionWrites).toContain("old.moderation_status = 'published'");
    expect(discussionWrites).toContain("new.body is not distinct from old.body");
    expect(commentLifecycle).toContain("perspective_comment_revisions");
    expect(commentLifecycle).toContain("Comment authors edit own comments");
    expect(commentLifecycle).toContain("grant select (\n  id, contribution_id, parent_comment_id, body, created_at, updated_at, moderation_status\n) on public.perspective_comments to anon, authenticated");
    expect(commentLifecycle).toContain("own_perspective_comments");
    expect(commentLifecycle).toContain("is_own_perspective_comment");
    expect(discussionWrites).toContain("public.is_zakyron_moderator()");
    expect(proposalsCollections).toContain("transition_perspective_proposal");
    expect(proposalsCollections).toContain("Collections can include only published perspectives or proposals");
    expect(proposalsCollections).toContain("is_zakyron_moderator()");
    expect(proposalsCollections).not.toContain("user_metadata");
    expect(authenticatedComments).toContain("new.moderation_status := 'published'");
    expect(authenticatedComments).toContain("Authors post comments");
    expect(authenticatedComments).toContain("p.discussion_status = 'open'");
    expect(authenticatedComments).toContain("Replies must stay on the same published contribution and one level deep");
    expect(authenticatedComments).toContain("grant select (discussion_status)");
    expect(authenticatedComments).not.toContain("grant insert on public.perspective_comments to anon");
  });

  it("keeps legacy release tokens and queueing behind the service role", () => {
    expect(legacyRelease).toContain("public.legacy_access_tokens from public, anon, authenticated");
    expect(legacyRelease).toContain("grant execute on function public.queue_eligible_legacy_releases() to service_role");
    expect(legacyRelease).toContain("grant execute on function public.consume_legacy_access(text) to service_role");
    expect(legacyRelease).not.toContain("grant select on public.legacy_access_tokens to authenticated");
    expect(legacyHardening).toContain("A revoked trusted recipient cannot be reactivated");
    expect(legacyHardening).toContain("A revoked release instruction cannot be reactivated");
    expect(legacyHardening).toContain("if coalesce(auth.role(), '') <> 'service_role'");
    expect(legacyHardening).toContain("legacy_item_is_eligible");
    expect(legacyConsent).toContain("order by c.decided_at desc, c.id desc");
    expect(legacyConsent).toContain("grant execute on function public.legacy_latest_consent_granted(uuid, public.consent_purpose) to service_role");
    expect(legacyConsent).toContain("grant execute on function public.consume_legacy_access(text) to service_role");
    expect(consentClock).toContain("alter column decided_at set default clock_timestamp()");
    expect(legacySchedule).toContain("legacy-continuity-release");
    expect(legacySchedule).toContain("'17 * * * *'");
    expect(legacySchedule).toContain("legacy_release_worker_secret");
    expect(legacySchedule).toContain("legacy_release_gateway_key");
    expect(legacySchedule).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}/);
    expect(legacySchedule).not.toContain("sb_secret_");
    expect(() => readFileSync(join(root, "../../vercel.json"), "utf8")).toThrow();
    expect(() => readFileSync(join(root, "vercel.json"), "utf8")).toThrow();
    const worker = readFileSync(join(root, "../../supabase/functions/legacy-continuity/index.ts"), "utf8");
    expect(worker).toContain('Idempotency-Key": "zakyron-legacy-" + delivery.id + "-" + tokenHash.slice(0, 16)');
    expect(worker).not.toContain('Idempotency-Key": "zakyron-legacy-" + delivery.id }');
  });
});
