"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function owner() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/account/sign-in?error=unavailable");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/account/sign-in?next=%2Farchive%2Frights");
  return { supabase, user: data.user };
}

export async function requestDeletion(_state: string, formData: FormData): Promise<string> {
  const { supabase, user } = await owner();
  if (formData.get("confirm") !== "yes") return "Confirm that you understand deletion is a reviewed request, not an immediate erase.";
  const note = String(formData.get("note") ?? "").replace(/\s+/g, " ").trim();
  if (note.length > 2000) return "That note is too long.";
  const open = await supabase
    .from("archive_rights_requests")
    .select("id")
    .eq("user_id", user.id)
    .eq("request_type", "deletion")
    .in("status", ["submitted", "under_review"])
    .limit(1)
    .maybeSingle();
  if (open.error) return "The archive could not read your rights requests.";
  if (open.data) return "A deletion request is already waiting for review.";
  const result = await supabase.from("archive_rights_requests").insert({
    user_id: user.id,
    request_type: "deletion",
    status: "submitted",
    note: note || null,
    resolved_at: null,
  });
  if (result.error?.code === "23505") return "A deletion request is already waiting for review.";
  if (result.error) return "The archive could not record that deletion request.";
  revalidatePath("/archive/rights");
  return "Your deletion request is recorded. It is not completed by this form. Backups, audit history, and legal retention may remain until a reviewed process says otherwise.";
}
