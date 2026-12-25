"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { staffMayModerate } from "@/lib/admin/session";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";
import { attachArchiveMediaToParent, discardUnattachedArchiveMedia } from "@/lib/archive/media-actions";
import {
  REPORT_REASONS,
  cleanText,
  contributionWritePayload,
  optionalText,
  readContributionFields,
  validateContributionFields,
} from "@/lib/perspectives/input";

function refreshPerspectivePaths(id?: string) {
  revalidatePath("/perspectives");
  revalidatePath("/perspectives/moderation");
  revalidatePath("/admin");
  revalidatePath("/admin/perspectives");
  revalidatePath("/archive/contributions");
  revalidatePath("/programmes");
  if (id) {
    revalidatePath(`/perspectives/${id}`);
    revalidatePath(`/archive/contributions/${id}`);
  }
}

async function requireUser(next: string) {
  const user = await currentUser();
  if (!user) redirect(`/account/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

function moderationReturn(formData: FormData) {
  const value = String(formData.get("returnTo") ?? "");
  if (value === "/admin/perspectives") return "/admin/perspectives";
  return "/perspectives/moderation";
}

async function requireModerator() {
  const user = await currentUser();
  if (!user || !(await staffMayModerate())) redirect("/perspectives");
  return user;
}

export async function createPerspective(_state: string, formData: FormData): Promise<string> {
  const user = await requireUser("/archive/contributions");
  const supabase = await createSupabaseServerClient();
  const cleanup = () => discardUnattachedArchiveMedia(formData.get("mediaAttachments"));
  if (!supabase) {
    await cleanup();
    return "The contribution service is unavailable.";
  }
  const fields = readContributionFields(formData);
  const invalid = validateContributionFields(fields, formData);
  if (invalid) {
    await cleanup();
    return invalid;
  }
  const publicSubmission = fields.visibility === "public";
  const { data, error } = await supabase
    .from("perspective_contributions")
    .insert({ owner_user_id: user.id, ...contributionWritePayload(fields, publicSubmission) })
    .select("id")
    .single();
  if (error || !data) {
    await cleanup();
    return error?.message?.includes("wait") ? "Please wait before sending another contribution." : "Your contribution could not be saved. Please try again.";
  }
  const media = await attachArchiveMediaToParent("perspective_contribution", data.id, formData.get("mediaAttachments"));
  refreshPerspectivePaths(data.id);
  if (media.error) return `Your contribution was saved. ${media.error}`;
  redirect(`/archive/contributions/${data.id}?notice=${publicSubmission ? "submitted" : "saved"}`);
}

export async function updatePerspective(_state: string, formData: FormData): Promise<string> {
  const id = cleanText(formData.get("id"), 80);
  const user = await requireUser(`/archive/contributions/${id}`);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The contribution service is unavailable.";
  const fields = readContributionFields(formData);
  const invalid = validateContributionFields(fields, formData);
  if (invalid) return invalid;
  const { data: existing } = await supabase
    .from("perspective_contributions")
    .select("id,owner_user_id,moderation_status")
    .eq("id", id)
    .eq("owner_user_id", user.id)
    .maybeSingle();
  if (!existing) return "That contribution could not be found.";
  if (existing.moderation_status === "published") return "Unpublish this contribution before editing it.";
  const publicSubmission = fields.visibility === "public";
  const { data: updated, error } = await supabase
    .from("perspective_contributions")
    .update(contributionWritePayload(fields, publicSubmission))
    .eq("id", id)
    .eq("owner_user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error || !updated) return "Your contribution could not be updated. It may have changed; refresh and try again.";
  refreshPerspectivePaths(id);
  redirect(`/archive/contributions/${id}?notice=${publicSubmission ? "submitted" : "saved"}`);
}

export async function unpublishPerspective(formData: FormData) {
  const id = cleanText(formData.get("id"), 80);
  const user = await requireUser(`/archive/contributions/${id}`);
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`/archive/contributions/${id}?error=unavailable`);
  const { data: updated, error } = await supabase
    .from("perspective_contributions")
    .update({ visibility: "private", moderation_status: "draft" })
    .eq("id", id)
    .eq("owner_user_id", user.id)
    .eq("moderation_status", "published")
    .select("id")
    .maybeSingle();
  if (error || !updated) redirect(`/archive/contributions/${id}?error=unpublish-failed`);
  refreshPerspectivePaths(id);
  redirect(`/archive/contributions/${id}?notice=unpublished`);
}

export async function deletePerspective(formData: FormData) {
  const id = cleanText(formData.get("id"), 80);
  const user = await requireUser("/archive/contributions");
  if (formData.get("confirm") !== "yes") redirect(`/archive/contributions/${id}?error=confirm-delete`);
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/archive/contributions?error=unavailable");
  const { data: deleted, error } = await supabase.from("perspective_contributions").delete().eq("id", id).eq("owner_user_id", user.id).select("id").maybeSingle();
  if (error || !deleted) redirect(`/archive/contributions/${id}?error=delete-failed`);
  refreshPerspectivePaths(id);
  redirect("/archive/contributions?notice=deleted");
}

export async function attestLegacyPerspective(formData: FormData) {
  const id = cleanText(formData.get("id"), 80);
  const user = await requireUser(`/archive/contributions/${id}`);
  if (formData.get("humanAuthorship") !== "yes") redirect(`/archive/contributions/${id}?error=attestation-required`);
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`/archive/contributions/${id}?error=unavailable`);
  const { data: updated, error } = await supabase
    .from("perspective_contributions")
    .update({
      human_authorship_attested: true,
      authorship_notice_version: "human-authorship-v1",
      authorship_attested_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("owner_user_id", user.id)
    .neq("moderation_status", "published")
    .select("id")
    .maybeSingle();
  if (error || !updated) redirect(`/archive/contributions/${id}?error=attestation-failed`);
  refreshPerspectivePaths(id);
  redirect(`/archive/contributions/${id}?notice=attested`);
}

export async function submitPerspectiveAppeal(_state: string, formData: FormData): Promise<string> {
  const id = cleanText(formData.get("id"), 80);
  await requireUser(`/archive/contributions/${id}`);
  const reason = cleanText(formData.get("reason"), 2000);
  if (reason.length < 12) return "Explain the appeal in at least 12 characters.";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The appeal service is unavailable.";
  const { error } = await supabase.from("perspective_appeals").insert({ contribution_id: id, reason });
  if (error) return error.message.includes("wait") ? "Please wait before sending another appeal." : "The appeal could not be submitted.";
  refreshPerspectivePaths(id);
  return "Your appeal has been submitted for second review.";
}

export async function createPerspectiveComment(_state: string, formData: FormData): Promise<string> {
  const contributionId = cleanText(formData.get("contributionId"), 80);
  await requireUser(`/perspectives/${contributionId}`);
  const body = cleanText(formData.get("body"), 5000);
  const parentId = optionalText(formData.get("parentCommentId"), 80);
  if (body.length < 2) return "Write a comment of at least 2 characters.";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The discussion service is unavailable.";
  const { error } = await supabase.from("perspective_comments").insert({
    contribution_id: contributionId,
    parent_comment_id: parentId,
    body,
  });
  if (error) return error.message.includes("wait") ? "Please wait before sending another comment." : "The comment could not be submitted for review.";
  refreshPerspectivePaths(contributionId);
  return "Your comment was submitted for human review. It will appear after approval.";
}

export async function reportPerspectiveTarget(_state: string, formData: FormData): Promise<string> {
  const contributionId = optionalText(formData.get("contributionId"), 80);
  const commentId = optionalText(formData.get("commentId"), 80);
  const reason = cleanText(formData.get("reason"), 40);
  const details = optionalText(formData.get("details"), 2000);
  const next = contributionId ? `/perspectives/${contributionId}` : "/perspectives";
  await requireUser(next);
  if (!REPORT_REASONS.includes(reason as (typeof REPORT_REASONS)[number])) return "Choose a valid report reason.";
  if (Boolean(contributionId) === Boolean(commentId)) return "Choose one published item to report.";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The reporting service is unavailable.";
  const { error } = await supabase.from("perspective_reports").insert({
    contribution_id: contributionId,
    comment_id: commentId,
    reason,
    details,
  });
  if (error) return error.message.includes("wait") ? "Please wait before sending another report." : "The report could not be submitted.";
  return "The report was sent for moderator review. Private records are not disclosed through reports.";
}

export async function moderatePerspective(formData: FormData) {
  await requireModerator();
  const id = cleanText(formData.get("id"), 80);
  const decision = cleanText(formData.get("decision"), 20);
  const reason = cleanText(formData.get("reason"), 2000);
  const returnTo = moderationReturn(formData);
  if (!id || !["published", "returned", "hidden", "removed"].includes(decision)) redirect(returnTo);
  if (reason.length < 3) redirect(`${returnTo}?error=reason-required`);
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`${returnTo}?error=unavailable`);
  const { data: updated, error } = await supabase
    .from("perspective_contributions")
    .update({
      moderation_status: decision,
      moderation_reason: reason,
      ...(decision === "published" ? { visibility: "public", published_at: new Date().toISOString() } : {}),
    })
    .eq("id", id)
    .eq("visibility", "public")
    .eq("moderation_status", "pending_review")
    .select("id")
    .maybeSingle();
  if (error || !updated) redirect(`${returnTo}?error=decision-failed`);
  refreshPerspectivePaths(id);
  redirect(`${returnTo}?notice=updated`);
}

export async function moderatePerspectiveComment(formData: FormData) {
  await requireModerator();
  const id = cleanText(formData.get("id"), 80);
  const decision = cleanText(formData.get("decision"), 20);
  const reason = cleanText(formData.get("reason"), 2000);
  const returnTo = moderationReturn(formData);
  if (!id || !["published", "hidden", "removed"].includes(decision) || reason.length < 3) {
    redirect(`${returnTo}?error=reason-required`);
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`${returnTo}?error=unavailable`);
  const { data: updated, error } = await supabase
    .from("perspective_comments")
    .update({ moderation_status: decision, moderation_reason: reason })
    .eq("id", id)
    .eq("moderation_status", "pending_review")
    .select("id")
    .maybeSingle();
  if (error || !updated) redirect(`${returnTo}?error=comment-decision-failed`);
  refreshPerspectivePaths();
  redirect(`${returnTo}?notice=comment-updated`);
}

export async function reviewPerspectiveReport(formData: FormData) {
  await requireModerator();
  const id = cleanText(formData.get("id"), 80);
  const status = cleanText(formData.get("status"), 20);
  const returnTo = moderationReturn(formData);
  if (!id || !["reviewing", "resolved", "dismissed"].includes(status)) redirect(returnTo);
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`${returnTo}?error=unavailable`);
  const { data: updated, error } = await supabase
    .from("perspective_reports")
    .update({ status })
    .eq("id", id)
    .in("status", ["open", "reviewing"])
    .select("id")
    .maybeSingle();
  if (error || !updated) redirect(`${returnTo}?error=report-failed`);
  refreshPerspectivePaths();
  redirect(`${returnTo}?notice=report-updated`);
}

export async function reviewPerspectiveAppeal(formData: FormData) {
  await requireModerator();
  const id = cleanText(formData.get("id"), 80);
  const contributionId = cleanText(formData.get("contributionId"), 80);
  const decision = cleanText(formData.get("decision"), 20);
  const reason = cleanText(formData.get("reason"), 2000);
  const returnTo = moderationReturn(formData);
  if (!id || !contributionId || !["upheld", "overturned"].includes(decision) || reason.length < 3) {
    redirect(`${returnTo}?error=reason-required`);
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`${returnTo}?error=unavailable`);
  const { error } = await supabase.rpc("review_perspective_appeal", {
    p_appeal_id: id,
    p_contribution_id: contributionId,
    p_decision: decision,
    p_reason: reason,
  });
  if (error) redirect(`${returnTo}?error=appeal-failed`);
  refreshPerspectivePaths(contributionId);
  redirect(`${returnTo}?notice=appeal-updated`);
}
