"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/lib/auth/registration";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const OPTIONAL = ["human_record", "public_publication", "research_participation", "family_sharing", "communications"] as const;

async function owner() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/account/sign-in?error=unavailable");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/account/sign-in");
  return { supabase, user: data.user };
}

export async function saveAccountConsent(_state: string, formData: FormData): Promise<string> {
  const { supabase, user } = await owner();
  const history = await supabase.from("user_consents").select("consent_type, status, created_at").eq("user_id", user.id).order("created_at", { ascending: false });
  if (history.error) return "The archive could not read your consent history.";
  const latest = new Map<string, string>();
  for (const row of history.data ?? []) {
    if (!latest.has(row.consent_type)) latest.set(row.consent_type, row.status);
  }
  const now = new Date().toISOString();
  const rows: Array<Record<string, string | null>> = [];
  if (latest.get("terms_of_use") !== "granted" || latest.get("privacy_policy") !== "granted") {
    if (formData.get("legal") !== "yes") return "Accept the Terms of Use and the Privacy Policy before using the private archive.";
    if (latest.get("terms_of_use") !== "granted") {
      rows.push({ user_id: user.id, consent_type: "terms_of_use", status: "granted", policy_version: TERMS_VERSION, granted_at: now, withdrawn_at: null, source: "account" });
    }
    if (latest.get("privacy_policy") !== "granted") {
      rows.push({ user_id: user.id, consent_type: "privacy_policy", status: "granted", policy_version: PRIVACY_VERSION, granted_at: now, withdrawn_at: null, source: "account" });
    }
  }
  for (const purpose of OPTIONAL) {
    const enabled = formData.get(purpose) === "on";
    const status = enabled ? "granted" : "withdrawn";
    if (latest.get(purpose) === status) continue;
    if (!latest.has(purpose) && !enabled) continue;
    rows.push({
      user_id: user.id,
      consent_type: purpose,
      status,
      policy_version: TERMS_VERSION,
      granted_at: enabled ? now : null,
      withdrawn_at: enabled ? null : now,
      source: "account",
    });
  }
  if (rows.length === 0) return "Those choices are already recorded.";
  const result = await supabase.from("user_consents").insert(rows);
  if (result.error) return "The archive could not save that choice.";
  revalidatePath("/archive/consent");
  return "Your decision was added to the consent history. Earlier decisions remain.";
}
