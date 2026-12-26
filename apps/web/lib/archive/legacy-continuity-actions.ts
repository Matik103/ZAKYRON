"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function ownerContext() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/account/sign-in?error=unavailable");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/account/sign-in?next=%2Farchive%2Flegacy");
  const record = await supabase.from("human_records").select("id").eq("owner_user_id", data.user.id).maybeSingle();
  if (record.error || !record.data) return { supabase, user: data.user, recordId: null as string | null };
  return { supabase, user: data.user, recordId: record.data.id as string };
}
function clean(value: FormDataEntryValue | null, max: number) {
  return String(value ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}
export async function addLegacyRecipient(_state: string, formData: FormData): Promise<string> {
  const { supabase, user, recordId } = await ownerContext();
  if (!recordId) return "Create your Human Record before designating a recipient.";
  const fullName = clean(formData.get("fullName"), 120);
  const email = clean(formData.get("email"), 254).toLowerCase();
  const relationship = clean(formData.get("relationship"), 80);
  if (fullName.length < 2) return "Enter the recipient's name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address.";
  if (email === (user.email ?? "").toLowerCase()) return "Choose someone other than your own account.";
  const result = await supabase.from("legacy_recipients").insert({ record_id: recordId, owner_user_id: user.id, full_name: fullName, email, relationship_label: relationship || null });
  if (result.error?.code === "23505") return "That email is already on your trusted-recipient list.";
  if (result.error) return "The recipient could not be saved. Please try again.";
  revalidatePath("/archive/legacy");
  revalidatePath("/archive/family");
  return "Trusted recipient added. This does not notify them or grant access now.";
}
export async function revokeLegacyRecipient(formData: FormData): Promise<void> {
  const { supabase, user, recordId } = await ownerContext();
  const recipientId = clean(formData.get("recipientId"), 36);
  if (!recordId || !/^[0-9a-f-]{36}$/i.test(recipientId)) redirect("/archive/legacy");
  const { error } = await supabase.from("legacy_recipients").update({ status: "revoked", revoked_at: new Date().toISOString() }).eq("id", recipientId).eq("record_id", recordId).eq("owner_user_id", user.id);
  if (!error) await supabase.from("legacy_release_rules").update({ status: "revoked", revoked_at: new Date().toISOString() }).eq("record_id", recordId).eq("owner_user_id", user.id).eq("recipient_id", recipientId);
  revalidatePath("/archive/legacy");
  revalidatePath("/archive/family");
  redirect("/archive/legacy");
}
export async function createLegacyReleaseRule(_state: string, formData: FormData): Promise<string> {
  const { supabase, user, recordId } = await ownerContext();
  if (!recordId) return "Create your Human Record first.";
  const consent = await supabase.from("consent_grants").select("decision, decided_at").eq("record_id", recordId).eq("purpose", "legacy_remember").order("decided_at", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle();
  if (consent.data?.decision !== "granted") return "First enable Legacy remembrance below. A release instruction cannot override or imply consent.";
  const recipientId = clean(formData.get("recipientId"), 36);
  const title = clean(formData.get("title"), 120);
  const triggerType = clean(formData.get("triggerType"), 32);
  const dateValue = clean(formData.get("releaseDate"), 10);
  const selected = formData.getAll("itemIds").map((value) => clean(value, 80));
  const parsed = selected.map((value) => {
    const [itemType, itemId] = value.split(":");
    return { itemType, itemId };
  }).filter((item) => ["archive_media", "life_event"].includes(item.itemType) && /^[0-9a-f-]{36}$/i.test(item.itemId));
  if (!/^[0-9a-f-]{36}$/i.test(recipientId)) return "Choose an active trusted recipient.";
  if (title.length < 3) return "Give this instruction a short title.";
  if (!["scheduled_date", "verified_death", "death_after_date"].includes(triggerType)) return "Choose a valid release condition.";
  if (parsed.length === 0 || parsed.length !== selected.length) return "Select at least one eligible item.";
  let releaseAt: string | null = null;
  if (triggerType === "scheduled_date" || triggerType === "death_after_date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return "Choose a release date.";
    const date = new Date(dateValue + "T00:00:00.000Z");
    if (!Number.isFinite(date.getTime()) || date.getTime() < Date.now() + 60_000) return "Choose a future date. Dates are interpreted at 00:00 UTC.";
    releaseAt = date.toISOString();
  }
  const recordState = await supabase.from("human_records").select("life_status").eq("id", recordId).eq("owner_user_id", user.id).maybeSingle();
  if (triggerType !== "scheduled_date" || recordState.data?.life_status === "death_verified") {
    const preservation = await supabase.from("consent_grants").select("decision, decided_at")
      .eq("record_id", recordId).eq("purpose", "legacy_preserve")
      .order("decided_at", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle();
    if (preservation.data?.decision !== "granted") {
      return "Death-based release requires both Legacy preservation and Legacy remembrance to be currently granted.";
    }
  }
  const recipient = await supabase.from("legacy_recipients").select("id").eq("id", recipientId).eq("record_id", recordId).eq("owner_user_id", user.id).eq("status", "active").maybeSingle();
  if (!recipient.data) return "That recipient is not active on this record.";
  const rule = await supabase.from("legacy_release_rules").insert({ record_id: recordId, owner_user_id: user.id, recipient_id: recipientId, title, trigger_type: triggerType, release_at: releaseAt }).select("id").single();
  if (rule.error || !rule.data) return "The release instruction could not be created.";
  const itemRows = parsed.map((item) => ({ rule_id: rule.data.id, record_id: recordId, owner_user_id: user.id, item_type: item.itemType, item_id: item.itemId }));
  const items = await supabase.from("legacy_release_items").insert(itemRows);
  if (items.error) {
    await supabase.from("legacy_release_rules").delete().eq("id", rule.data.id).eq("owner_user_id", user.id);
    return "The selected items could not be attached. No release instruction was saved.";
  }
  revalidatePath("/archive/legacy");
  return "Your release instruction is saved. It will only be queued when its condition is met, your latest remembrance consent remains granted, and at least one selected item is still eligible.";
}
export async function updateLegacyReleaseRule(formData: FormData): Promise<void> {
  const { supabase, user, recordId } = await ownerContext();
  const ruleId = clean(formData.get("ruleId"), 36);
  const status = clean(formData.get("status"), 16);
  if (!recordId || !/^[0-9a-f-]{36}$/i.test(ruleId) || !["active", "paused", "revoked"].includes(status)) redirect("/archive/legacy");
  const existing = await supabase.from("legacy_release_rules").select("status").eq("id", ruleId).eq("record_id", recordId).eq("owner_user_id", user.id).maybeSingle();
  if (!existing.data || existing.data.status === "revoked") redirect("/archive/legacy");
  await supabase.from("legacy_release_rules").update({ status, revoked_at: status === "revoked" ? new Date().toISOString() : null }).eq("id", ruleId).eq("record_id", recordId).eq("owner_user_id", user.id);
  revalidatePath("/archive/legacy");
  revalidatePath("/archive/family");
  redirect("/archive/legacy");
}
