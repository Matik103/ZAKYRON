"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

const read = (value: FormDataEntryValue | null, max: number) => String(value ?? "").trim().slice(0, max);

export async function editPerspective(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");
  const id = read(formData.get("id"), 64);
  const title = read(formData.get("title"), 180);
  const body = read(formData.get("body"), 20000);
  const topic = read(formData.get("topic"), 100);
  if (!id || title.length < 3 || body.length < 20) redirect("/archive/contributions?edit=invalid");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/archive/contributions?edit=unavailable");
  const { data, error } = await supabase.rpc("edit_own_perspective", {
    p_contribution_id: id,
    p_title: title,
    p_body: body,
    p_topic: topic,
  });
  if (error) redirect("/archive/contributions?edit=not-saved");
  revalidatePath("/archive/contributions");
  revalidatePath("/perspectives");
  revalidatePath(`/perspectives/${id}`);
  redirect(`/archive/contributions?edit=${data === "updated_pending_review" ? "pending-review" : "saved"}`);
}

export async function unpublishPerspective(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");
  const id = read(formData.get("id"), 64);
  if (!id) redirect("/archive/contributions?unpublish=not-found");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/archive/contributions?unpublish=unavailable");
  const { error } = await supabase.rpc("unpublish_own_perspective", { p_contribution_id: id });
  if (error) redirect("/archive/contributions?unpublish=not-saved");
  revalidatePath("/archive/contributions");
  revalidatePath("/perspectives");
  revalidatePath(`/perspectives/${id}`);
  redirect("/archive/contributions?unpublish=saved");
}

export async function appealPerspectiveModeration(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");
  const id = read(formData.get("id"), 64);
  const reason = read(formData.get("reason"), 3000);
  if (!id || reason.length < 20) redirect("/archive/contributions?appeal=invalid");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/archive/contributions?appeal=unavailable");
  const { error } = await supabase.from("perspective_moderation_appeals").insert({
    contribution_id: id,
    appellant_user_id: user.id,
    reason,
  });
  if (error) {
    const duplicate = error.code === "23505";
    redirect(`/archive/contributions?appeal=${duplicate ? "already-pending" : "not-saved"}`);
  }
  revalidatePath("/archive/contributions");
  redirect("/archive/contributions?appeal=submitted");
}

export async function resolvePerspectiveAppeal(formData: FormData) {
  const user = await currentUser();
  if (user?.app_metadata?.zakyron_moderator !== true) redirect("/perspectives");
  const id = read(formData.get("appealId"), 64);
  const decision = read(formData.get("decision"), 20);
  const note = read(formData.get("note"), 2000);
  if (!id || !["upheld", "overturned", "closed"].includes(decision)) redirect("/perspectives/moderation?appeal=invalid");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/perspectives/moderation?appeal=unavailable");
  const { data: appeal, error: readError } = await supabase
    .from("perspective_moderation_appeals")
    .select("id,contribution_id,status")
    .eq("id", id)
    .eq("status", "pending")
    .maybeSingle();
  if (readError || !appeal) redirect("/perspectives/moderation?appeal=not-found");
  const { error } = await supabase.from("perspective_moderation_appeals").update({
    status: decision,
    reviewer_user_id: user.id,
    reviewer_note: note || null,
    reviewed_at: new Date().toISOString(),
  }).eq("id", id);
  if (error) redirect("/perspectives/moderation?appeal=not-saved");
  if (decision === "overturned") {
    const { error: restoreError } = await supabase.from("perspective_contributions").update({
      moderation_status: "pending_review",
      published_at: null,
    }).eq("id", appeal.contribution_id);
    if (restoreError) redirect("/perspectives/moderation?appeal=restore-failed");
  }
  await supabase.rpc("record_perspective_audit", {
    p_target_type: "appeal",
    p_target_id: id,
    p_action: decision,
    p_reason: note || null,
  });
  revalidatePath("/perspectives/moderation");
  revalidatePath("/archive/contributions");
  revalidatePath("/perspectives");
  redirect("/perspectives/moderation?appeal=resolved");
}
