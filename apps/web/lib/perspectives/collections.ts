"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { staffMayModerate } from "@/lib/admin/session";
import { cleanText, collectionSlugFromTitle, CONTRIBUTION_TOPICS, optionalText } from "@/lib/perspectives/input";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

async function requireModerator() {
  const user = await currentUser();
  if (!user || !(await staffMayModerate())) redirect("/perspectives");
  return user;
}

function refreshCollectionPaths(slug?: string) {
  revalidatePath("/perspectives");
  revalidatePath("/perspectives/collections");
  revalidatePath("/admin/perspectives");
  revalidatePath("/admin/perspectives/collections");
  if (slug) revalidatePath(`/perspectives/collections/${slug}`);
}

async function writeCollectionEvent(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  collectionId: string,
  actorId: string,
  decision: string,
  reason: string,
) {
  await supabase.from("perspective_collection_events").insert({
    collection_id: collectionId,
    decision,
    reason,
    actor_user_id: actorId,
  });
}

export async function createThematicCollection(formData: FormData) {
  const user = await requireModerator();
  const title = cleanText(formData.get("title"), 120);
  const description = cleanText(formData.get("description"), 1000);
  const topic = cleanText(formData.get("topic"), 100);
  const slug = collectionSlugFromTitle(cleanText(formData.get("slug"), 80) || title);
  const reason = cleanText(formData.get("reason"), 2000);
  if (title.length < 3 || description.length < 10 || slug.length < 3 || reason.length < 3) {
    redirect("/admin/perspectives/collections?error=invalid");
  }
  if (!CONTRIBUTION_TOPICS.includes(topic as (typeof CONTRIBUTION_TOPICS)[number])) {
    redirect("/admin/perspectives/collections?error=invalid");
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin/perspectives/collections?error=unavailable");
  const { data, error } = await supabase
    .from("perspective_thematic_collections")
    .insert({
      slug,
      title,
      description,
      topic,
      published: false,
      created_by: user.id,
    })
    .select("id,slug")
    .single();
  if (error || !data) redirect("/admin/perspectives/collections?error=create-failed");
  await writeCollectionEvent(supabase, data.id, user.id, "created", reason);
  refreshCollectionPaths(data.slug);
  redirect(`/admin/perspectives/collections?notice=created`);
}

export async function updateThematicCollection(formData: FormData) {
  const user = await requireModerator();
  const id = cleanText(formData.get("id"), 80);
  const title = cleanText(formData.get("title"), 120);
  const description = cleanText(formData.get("description"), 1000);
  const topic = cleanText(formData.get("topic"), 100);
  const reason = cleanText(formData.get("reason"), 2000);
  if (!id || title.length < 3 || description.length < 10 || reason.length < 3) {
    redirect("/admin/perspectives/collections?error=invalid");
  }
  if (!CONTRIBUTION_TOPICS.includes(topic as (typeof CONTRIBUTION_TOPICS)[number])) {
    redirect("/admin/perspectives/collections?error=invalid");
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin/perspectives/collections?error=unavailable");
  const { data, error } = await supabase
    .from("perspective_thematic_collections")
    .update({ title, description, topic })
    .eq("id", id)
    .select("id,slug")
    .maybeSingle();
  if (error || !data) redirect("/admin/perspectives/collections?error=update-failed");
  await writeCollectionEvent(supabase, data.id, user.id, "updated", reason);
  refreshCollectionPaths(data.slug);
  redirect("/admin/perspectives/collections?notice=updated");
}

export async function setThematicCollectionPublished(formData: FormData) {
  const user = await requireModerator();
  const id = cleanText(formData.get("id"), 80);
  const published = formData.get("published") === "yes";
  const reason = cleanText(formData.get("reason"), 2000);
  if (!id || reason.length < 3) redirect("/admin/perspectives/collections?error=reason-required");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin/perspectives/collections?error=unavailable");
  const { data, error } = await supabase
    .from("perspective_thematic_collections")
    .update({ published })
    .eq("id", id)
    .select("id,slug")
    .maybeSingle();
  if (error || !data) redirect("/admin/perspectives/collections?error=publish-failed");
  await writeCollectionEvent(supabase, data.id, user.id, published ? "published" : "unpublished", reason);
  refreshCollectionPaths(data.slug);
  redirect(`/admin/perspectives/collections?notice=${published ? "published" : "unpublished"}`);
}

export async function addThematicCollectionItem(formData: FormData) {
  const user = await requireModerator();
  const collectionId = cleanText(formData.get("collectionId"), 80);
  const contributionId = cleanText(formData.get("contributionId"), 80);
  const reason = cleanText(formData.get("reason"), 2000);
  if (!collectionId || !contributionId || reason.length < 3) {
    redirect("/admin/perspectives/collections?error=invalid");
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin/perspectives/collections?error=unavailable");
  const { data: collection } = await supabase
    .from("perspective_thematic_collections")
    .select("id,slug")
    .eq("id", collectionId)
    .maybeSingle();
  if (!collection) redirect("/admin/perspectives/collections?error=missing");
  const { count } = await supabase
    .from("perspective_thematic_collection_items")
    .select("contribution_id", { count: "exact", head: true })
    .eq("collection_id", collectionId);
  const { error } = await supabase.from("perspective_thematic_collection_items").insert({
    collection_id: collectionId,
    contribution_id: contributionId,
    display_order: count ?? 0,
    created_by: user.id,
  });
  if (error) redirect("/admin/perspectives/collections?error=item-failed");
  await writeCollectionEvent(supabase, collectionId, user.id, "item_added", reason);
  refreshCollectionPaths(collection.slug);
  redirect("/admin/perspectives/collections?notice=item-added");
}

export async function removeThematicCollectionItem(formData: FormData) {
  const user = await requireModerator();
  const collectionId = cleanText(formData.get("collectionId"), 80);
  const contributionId = cleanText(formData.get("contributionId"), 80);
  const reason = optionalText(formData.get("reason"), 2000) || "Removed from the curated collection.";
  if (!collectionId || !contributionId) redirect("/admin/perspectives/collections?error=invalid");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin/perspectives/collections?error=unavailable");
  const { data: collection } = await supabase
    .from("perspective_thematic_collections")
    .select("id,slug")
    .eq("id", collectionId)
    .maybeSingle();
  const { error } = await supabase
    .from("perspective_thematic_collection_items")
    .delete()
    .eq("collection_id", collectionId)
    .eq("contribution_id", contributionId);
  if (error || !collection) redirect("/admin/perspectives/collections?error=item-failed");
  await writeCollectionEvent(supabase, collectionId, user.id, "item_removed", reason);
  refreshCollectionPaths(collection.slug);
  redirect("/admin/perspectives/collections?notice=item-removed");
}
