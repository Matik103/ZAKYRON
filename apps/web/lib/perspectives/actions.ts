"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

const TYPES = ["reflection", "question", "idea", "proposal"] as const;
const TOPICS = ["Human dignity and rights", "Society and governance", "Education and learning", "Health and wellbeing", "Work and economic life", "Family and relationships", "Culture and identity", "Science and technology", "Environment and future generations", "Philosophy and meaning", "Peace and conflict", "Community and belonging"] as const;
const value = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max);

export async function createPerspective(_state: string, formData: FormData): Promise<string> {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The contribution service is unavailable.";
  const type = value(formData.get("type"), 20);
  const title = value(formData.get("title"), 180);
  const body = value(formData.get("body"), 20000);
  const topic = value(formData.get("topic"), 100);
  const visibility = value(formData.get("visibility"), 20);
  const displayName = value(formData.get("displayName"), 120);
  if (!TYPES.includes(type as typeof TYPES[number])) return "Choose a valid contribution type.";
  if (title.length < 3 || body.length < 20) return "Add a title and at least 20 characters of context.";
  if (!TOPICS.includes(topic as typeof TOPICS[number])) return "Choose a valid topic.";
  if (visibility !== "private" && visibility !== "public") return "Choose a valid visibility.";
  if (visibility === "public" && formData.get("confirmPublic") !== "yes") return "Confirm your public submission.";
  const { error } = await supabase.from("perspective_contributions").insert({
    owner_user_id: user.id,
    contribution_type: type,
    title,
    body,
    topic,
    visibility,
    moderation_status: visibility === "public" ? "pending_review" : "draft",
    public_display_name: visibility === "public" ? (displayName || "A ZAKYRON contributor") : null,
    publication_notice_version: visibility === "public" ? "human-perspectives-publication-v1" : null,
    publication_confirmed_at: visibility === "public" ? new Date().toISOString() : null,
  });
  if (error) return "Your contribution could not be saved. Please try again.";
  revalidatePath("/archive/contributions");
  revalidatePath("/perspectives");
  return visibility === "public" ? "Submitted for human review. It will not appear publicly until approved." : "Your private draft has been saved.";
}

export async function moderatePerspective(formData: FormData) {
  const user = await currentUser();
  if (user?.app_metadata?.zakyron_moderator !== true) redirect("/perspectives");
  const id = value(formData.get("id"), 80);
  const decision = value(formData.get("decision"), 20);
  if (!id || !["published", "returned", "hidden", "removed"].includes(decision)) redirect("/perspectives/moderation");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/perspectives/moderation?error=unavailable");
  const { data: current, error: readError } = await supabase
    .from("perspective_contributions")
    .select("id,visibility,moderation_status")
    .eq("id", id)
    .maybeSingle();
  if (readError || !current || current.visibility !== "public") redirect("/perspectives/moderation?error=not-found");
  const allowed =
    (current.moderation_status === "pending_review" && ["published", "returned", "hidden", "removed"].includes(decision))
    || (current.moderation_status === "published" && ["hidden", "removed"].includes(decision))
    || (current.moderation_status === "hidden" && ["published", "removed"].includes(decision));
  if (!allowed) redirect("/perspectives/moderation?error=invalid-decision");
  const { error } = await supabase.from("perspective_contributions").update({
    moderation_status: decision,
    ...(decision === "published" ? { visibility: "public", published_at: new Date().toISOString() } : {}),
  }).eq("id", id);
  if (error) redirect("/perspectives/moderation?error=not-saved");
  const { error: auditError } = await supabase.rpc("record_perspective_audit", { p_target_type: "contribution", p_target_id: id, p_action: decision, p_reason: null });
  if (auditError) redirect("/perspectives/moderation?error=audit-record");
  revalidatePath("/perspectives");
  revalidatePath(`/perspectives/${id}`);
  revalidatePath("/perspectives/moderation");
  redirect("/perspectives/moderation?notice=updated");
}
