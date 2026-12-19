"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

const read = (value: FormDataEntryValue | null, max: number) => String(value ?? "").trim().slice(0, max);
const STATUSES = ["exploring", "discussing", "researching", "testing", "concluded", "archived"] as const;

function isPerspectiveEditor(user: { app_metadata?: Record<string, unknown> } | null) {
  return user?.app_metadata?.zakyron_moderator === true || user?.app_metadata?.zakyron_editor === true;
}

function revalidateProposalPaths(id?: string) {
  revalidatePath("/archive/contributions");
  revalidatePath("/perspectives");
  revalidatePath("/perspectives/proposals");
  revalidatePath("/perspectives/moderation");
  revalidatePath("/perspectives/moderation/collections");
  if (id) {
    revalidatePath("/perspectives/proposals/" + id);
    revalidatePath("/archive/contributions/proposal/" + id);
  }
}

function proposalFields(formData: FormData) {
  return {
    title: read(formData.get("title"), 180),
    topic: read(formData.get("topic"), 100),
    displayName: read(formData.get("displayName"), 120),
    problem: read(formData.get("problem"), 6000),
    approach: read(formData.get("approach"), 8000),
    beneficiaries: read(formData.get("beneficiaries"), 4000),
    tradeoffs: read(formData.get("tradeoffs"), 5000),
    evidence: read(formData.get("evidence"), 4000),
    feedback: read(formData.get("feedback"), 2000),
  };
}

export async function createStructuredProposal(_state: string, formData: FormData): Promise<string> {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions/proposal");

  const fields = proposalFields(formData);
  const visibility = read(formData.get("visibility"), 20);

  if (fields.title.length < 3 || fields.problem.length < 20 || fields.approach.length < 20) {
    return "Add a title, describe the problem, and explain the proposed approach (at least 20 characters each).";
  }
  if (visibility !== "private" && visibility !== "public") return "Choose a valid visibility.";
  if (visibility === "public" && formData.get("confirmPublic") !== "yes") {
    return "Confirm the public submission notice before submitting.";
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The proposal service is unavailable. Please try again shortly.";

  const { data, error } = await supabase.rpc("create_own_perspective_proposal", {
    p_title: fields.title,
    p_topic: fields.topic,
    p_public_display_name: fields.displayName || null,
    p_problem: fields.problem,
    p_proposed_approach: fields.approach,
    p_intended_beneficiaries: fields.beneficiaries || null,
    p_tradeoffs_and_risks: fields.tradeoffs || null,
    p_evidence_references: fields.evidence || null,
    p_feedback_requested: fields.feedback || null,
    p_visibility: visibility,
    p_confirm_public: visibility === "public",
  });

  if (error || !data) return "The proposal could not be saved. Please try again or contact support if the issue continues.";

  revalidateProposalPaths(String(data));
  redirect("/archive/contributions/proposal/" + data + (visibility === "public" ? "?saved=pending-review" : "?saved=private"));
}

export async function updateStructuredProposal(_state: string, formData: FormData): Promise<string> {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");

  const id = read(formData.get("proposalId"), 64);
  const fields = proposalFields(formData);
  if (!id) return "The proposal could not be identified.";
  if (fields.title.length < 3 || fields.problem.length < 20 || fields.approach.length < 20) {
    return "Add a title, describe the problem, and explain the proposed approach (at least 20 characters each).";
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The proposal service is unavailable. Please try again shortly.";

  const { data, error } = await supabase.rpc("update_own_perspective_proposal", {
    p_contribution_id: id,
    p_title: fields.title,
    p_topic: fields.topic,
    p_public_display_name: fields.displayName || null,
    p_problem: fields.problem,
    p_proposed_approach: fields.approach,
    p_intended_beneficiaries: fields.beneficiaries || null,
    p_tradeoffs_and_risks: fields.tradeoffs || null,
    p_evidence_references: fields.evidence || null,
    p_feedback_requested: fields.feedback || null,
  });
  if (error) return "The proposal could not be updated. Please try again or contact support if the issue continues.";

  revalidateProposalPaths(id);
  return data === "updated_pending_review"
    ? "Your changes were saved and the public proposal has returned to human review. It will not appear publicly until approved again."
    : "Your private proposal draft has been updated.";
}

export async function submitOwnProposal(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");

  const id = read(formData.get("proposalId"), 64);
  const displayName = read(formData.get("displayName"), 120);
  if (!id) redirect("/archive/contributions?proposal=invalid");
  if (formData.get("confirmPublic") !== "yes") {
    redirect("/archive/contributions/proposal/" + id + "?error=confirm-public");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/archive/contributions/proposal/" + id + "?error=unavailable");

  const { error } = await supabase.rpc("submit_own_perspective_proposal", {
    p_contribution_id: id,
    p_public_display_name: displayName || null,
    p_confirm_public: true,
  });
  if (error) redirect("/archive/contributions/proposal/" + id + "?error=not-submitted");

  revalidateProposalPaths(id);
  redirect("/archive/contributions/proposal/" + id + "?saved=pending-review");
}

export async function unpublishOwnProposal(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");
  const id = read(formData.get("proposalId"), 64);
  if (!id) redirect("/archive/contributions?proposal=invalid");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/archive/contributions/proposal/" + id + "?error=unavailable");
  const { error } = await supabase.rpc("unpublish_own_perspective", { p_contribution_id: id });
  if (error) redirect("/archive/contributions/proposal/" + id + "?error=not-saved");
  revalidateProposalPaths(id);
  redirect("/archive/contributions/proposal/" + id + "?saved=private");
}

export async function transitionOwnProposal(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");

  const id = read(formData.get("proposalId"), 64);
  const status = read(formData.get("status"), 20);
  if (!id || !STATUSES.includes(status as typeof STATUSES[number])) redirect("/archive/contributions?proposal=invalid");

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/archive/contributions?proposal=unavailable");

  const { error } = await supabase.rpc("transition_own_perspective_proposal", {
    p_contribution_id: id,
    p_next_status: status,
  });
  if (error) redirect("/archive/contributions/proposal/" + id + "?error=not-saved");

  revalidateProposalPaths(id);
  redirect("/archive/contributions/proposal/" + id + "?saved=stage");
}

export async function moderateProposalLifecycle(formData: FormData) {
  const user = await currentUser();
  if (!isPerspectiveEditor(user)) redirect("/perspectives");

  const id = read(formData.get("proposalId"), 64);
  const status = read(formData.get("status"), 20);
  const reason = read(formData.get("reason"), 2000);
  if (!id || !STATUSES.includes(status as typeof STATUSES[number])) {
    redirect("/perspectives/moderation?error=invalid-decision");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/perspectives/moderation?error=unavailable");

  const { error } = await supabase.rpc("moderate_perspective_proposal_lifecycle", {
    p_contribution_id: id,
    p_next_status: status,
    p_reason: reason || null,
  });
  if (error) redirect("/perspectives/moderation?error=not-saved");

  revalidateProposalPaths(id);
  redirect("/perspectives/moderation?notice=updated");
}

export async function saveThematicCollection(_state: string, formData: FormData): Promise<string> {
  const user = await currentUser();
  if (!isPerspectiveEditor(user)) redirect("/perspectives");

  const collectionId = read(formData.get("collectionId"), 64);
  const slug = read(formData.get("slug"), 80).toLowerCase();
  const title = read(formData.get("title"), 120);
  const description = read(formData.get("description"), 1000);
  const topic = read(formData.get("topic"), 100);
  const published = formData.get("published") === "yes";
  const displayOrder = Number.parseInt(read(formData.get("displayOrder"), 8) || "0", 10);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The collection service is unavailable. Please try again shortly.";

  const { error } = await supabase.rpc("save_perspective_thematic_collection", {
    p_slug: slug,
    p_title: title,
    p_description: description,
    p_topic: topic,
    p_published: published,
    p_display_order: Number.isFinite(displayOrder) ? displayOrder : 0,
    p_collection_id: collectionId || null,
  });
  if (error) return "The collection could not be saved. Check the slug, title, and description, then try again.";

  revalidateProposalPaths();
  return published ? "The collection was saved and published." : "The collection was saved as an unpublished draft.";
}

export async function addThematicCollectionItem(formData: FormData) {
  const user = await currentUser();
  if (!isPerspectiveEditor(user)) redirect("/perspectives");
  const collectionId = read(formData.get("collectionId"), 64);
  const contributionId = read(formData.get("contributionId"), 64);
  if (!collectionId || !contributionId) redirect("/perspectives/moderation/collections?error=invalid");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/perspectives/moderation/collections?error=unavailable");
  const { error } = await supabase.rpc("add_perspective_thematic_collection_item", {
    p_collection_id: collectionId,
    p_contribution_id: contributionId,
    p_display_order: 0,
  });
  if (error) redirect("/perspectives/moderation/collections?error=not-saved");
  revalidateProposalPaths(contributionId);
  redirect("/perspectives/moderation/collections?saved=item");
}

export async function removeThematicCollectionItem(formData: FormData) {
  const user = await currentUser();
  if (!isPerspectiveEditor(user)) redirect("/perspectives");
  const collectionId = read(formData.get("collectionId"), 64);
  const contributionId = read(formData.get("contributionId"), 64);
  if (!collectionId || !contributionId) redirect("/perspectives/moderation/collections?error=invalid");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/perspectives/moderation/collections?error=unavailable");
  const { error } = await supabase.rpc("remove_perspective_thematic_collection_item", {
    p_collection_id: collectionId,
    p_contribution_id: contributionId,
  });
  if (error) redirect("/perspectives/moderation/collections?error=not-saved");
  revalidateProposalPaths(contributionId);
  redirect("/perspectives/moderation/collections?saved=removed");
}
