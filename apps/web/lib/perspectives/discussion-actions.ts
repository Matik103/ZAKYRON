"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

const read = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max);
const REPORT_REASONS = ["harassment", "hate_or_discrimination", "personal_information", "spam", "threat_or_violence", "other"] as const;

export async function createPerspectiveComment(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/perspectives");
  const perspectiveId = read(formData.get("perspectiveId"), 64);
  const body = read(formData.get("body"), 4000);
  const parentId = read(formData.get("parentId"), 64);
  if (!perspectiveId || body.length < 2) redirect("/perspectives");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/perspectives");
  const since = new Date(Date.now() - 60_000).toISOString();
  const { data: recentCount, error: countError } = await supabase.rpc("own_recent_perspective_comment_count", { p_since: since });
  if (countError) redirect(`/perspectives/${perspectiveId}?discussion=not-saved`);
  if ((recentCount ?? 0) >= 5) redirect(`/perspectives/${perspectiveId}?discussion=rate-limited`);
  const { error } = await supabase.from("perspective_comments").insert({
    perspective_id: perspectiveId,
    author_user_id: user.id,
    body,
    parent_comment_id: parentId || null,
  });
  if (error) redirect(`/perspectives/${perspectiveId}?discussion=not-saved`);
  revalidatePath(`/perspectives/${perspectiveId}`);
  redirect(`/perspectives/${perspectiveId}?discussion=posted`);
}

export async function reportPerspectiveComment(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/perspectives");
  const commentId = read(formData.get("commentId"), 64);
  const perspectiveId = read(formData.get("perspectiveId"), 64);
  const reason = read(formData.get("reason"), 40);
  const details = read(formData.get("details"), 1200);
  if (!commentId || !perspectiveId || !REPORT_REASONS.includes(reason as typeof REPORT_REASONS[number])) redirect("/perspectives");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`/perspectives/${perspectiveId}?discussion=report-failed`);
  const { error } = await supabase.from("perspective_comment_reports").insert({
    comment_id: commentId,
    reporter_user_id: user.id,
    reason,
    details: details || null,
  });
  if (error) {
    const duplicate = error.code === "23505" || /duplicate|unique/i.test(error.message);
    redirect(`/perspectives/${perspectiveId}?discussion=${duplicate ? "already-reported" : "report-failed"}`);
  }
  redirect(`/perspectives/${perspectiveId}?discussion=reported`);
}

export async function moderatePerspectiveComment(formData: FormData) {
  const user = await currentUser();
  if (user?.app_metadata?.zakyron_moderator !== true) redirect("/perspectives");
  const commentId = read(formData.get("commentId"), 64);
  const decision = read(formData.get("decision"), 20);
  if (!commentId || !["hidden", "removed", "visible"].includes(decision)) redirect("/perspectives/moderation");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/perspectives/moderation?error=unavailable");
  const { error } = await supabase.from("perspective_comments").update({ moderation_status: decision }).eq("id", commentId);
  if (error) redirect("/perspectives/moderation?error=not-saved");
  const { error: auditError } = await supabase.rpc("record_perspective_audit", { p_target_type: "comment", p_target_id: commentId, p_action: decision, p_reason: null });
  if (auditError) redirect("/perspectives/moderation?error=audit-record");
  revalidatePath("/perspectives");
  revalidatePath("/perspectives/moderation");
  redirect("/perspectives/moderation?discussion=updated");
}

export async function reviewPerspectiveReport(formData: FormData) {
  const user = await currentUser();
  if (user?.app_metadata?.zakyron_moderator !== true) redirect("/perspectives");
  const reportId = read(formData.get("reportId"), 64);
  const decision = read(formData.get("decision"), 20);
  if (!reportId || !["reviewed", "actioned", "dismissed"].includes(decision)) redirect("/perspectives/moderation");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/perspectives/moderation?error=unavailable");
  const { error } = await supabase.from("perspective_comment_reports").update({
    status: decision,
    reviewed_at: new Date().toISOString(),
    reviewed_by: user.id,
  }).eq("id", reportId);
  if (error) redirect("/perspectives/moderation?error=not-saved");
  const { error: auditError } = await supabase.rpc("record_perspective_audit", { p_target_type: "comment", p_target_id: commentId, p_action: `report_${decision}`, p_reason: details || null });
  if (auditError) redirect("/perspectives/moderation?error=audit-record");
  revalidatePath("/perspectives/moderation");
  redirect("/perspectives/moderation?report=updated");
}
