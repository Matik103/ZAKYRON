"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

const read = (value: FormDataEntryValue | null, max: number) => String(value ?? "").trim().slice(0, max);

export async function createStructuredProposal(_state: string, formData: FormData): Promise<string> {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions/proposal");

  const title = read(formData.get("title"), 180);
  const topic = read(formData.get("topic"), 100);
  const displayName = read(formData.get("displayName"), 120);
  const problem = read(formData.get("problem"), 6000);
  const approach = read(formData.get("approach"), 8000);
  const beneficiaries = read(formData.get("beneficiaries"), 4000);
  const tradeoffs = read(formData.get("tradeoffs"), 5000);
  const evidence = read(formData.get("evidence"), 4000);
  const feedback = read(formData.get("feedback"), 2000);
  const visibility = read(formData.get("visibility"), 20);

  if (title.length < 3 || problem.length < 20 || approach.length < 20) {
    return "Add a title, describe the problem, and explain the proposed approach (at least 20 characters each).";
  }
  if (visibility !== "private" && visibility !== "public") return "Choose a valid visibility.";
  if (visibility === "public" && formData.get("confirmPublic") !== "yes") {
    return "Confirm the public submission notice before submitting.";
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The proposal service is unavailable. Please try again shortly.";

  const { error } = await supabase.rpc("create_own_perspective_proposal", {
    p_title: title,
    p_topic: topic,
    p_public_display_name: displayName || null,
    p_problem: problem,
    p_proposed_approach: approach,
    p_intended_beneficiaries: beneficiaries || null,
    p_tradeoffs_and_risks: tradeoffs || null,
    p_evidence_references: evidence || null,
    p_feedback_requested: feedback || null,
    p_visibility: visibility,
    p_confirm_public: visibility === "public",
  });

  if (error) return "The proposal could not be saved. Please try again or contact support if the issue continues.";

  revalidatePath("/archive/contributions");
  revalidatePath("/perspectives");
  revalidatePath("/perspectives/proposals");
  return visibility === "public"
    ? "Your proposal has been submitted for human review. It will not appear publicly until approved."
    : "Your private proposal draft has been saved.";
}

export async function transitionOwnProposal(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");

  const id = read(formData.get("proposalId"), 64);
  const status = read(formData.get("status"), 20);
  const allowed = ["exploring", "discussing", "researching", "testing", "concluded", "archived"];
  if (!id || !allowed.includes(status)) redirect("/archive/contributions?proposal=invalid");

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/archive/contributions?proposal=unavailable");

  const { error } = await supabase.rpc("transition_own_perspective_proposal", {
    p_contribution_id: id,
    p_next_status: status,
  });
  if (error) redirect("/archive/contributions?proposal=not-saved");

  revalidatePath("/archive/contributions");
  revalidatePath("/perspectives/proposals/" + id);
  revalidatePath("/perspectives/proposals");
  redirect("/perspectives/proposals/" + id + "?updated=1");
}
