"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { safeAdminNextPath } from "@/lib/admin/host";
import { currentStaffAccount } from "@/lib/admin/session";
import { normalizeEmail, passwordProblems } from "@/lib/auth/registration";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { publicSupabaseConfig } from "@/lib/supabase/config";

const GENERIC = "Those details could not be used. Check them and try again.";

async function origin() {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const local = host?.startsWith("localhost") || host?.startsWith("127.0.0.1") || host?.startsWith("admin.localhost") || host?.startsWith("admin.127.0.0.1");
  const proto = headerStore.get("x-forwarded-proto") ?? (local ? "http" : "https");
  if (!host) return "https://admin.zakyron.org";
  return `${proto}://${host}`;
}

export async function adminSignIn(_state: string, formData: FormData): Promise<string> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const next = safeAdminNextPath(String(formData.get("next") ?? ""));
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The staff sign-in service is unavailable right now.";
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return GENERIC;
  const staff = await currentStaffAccount();
  if (!staff || staff.status === "disabled") {
    await supabase.auth.signOut();
    return GENERIC;
  }
  if (staff.status === "invited") redirect("/admin/set-password");
  redirect(next);
}

export async function adminRecoverPassword(_state: string, formData: FormData): Promise<string> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!email.includes("@")) return "If a staff account can use that address, a recovery message will be sent.";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The staff sign-in service is unavailable right now.";
  const site = await origin();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${site}/auth/callback?next=/admin/set-password`,
  });
  return "If a staff account can use that address, a recovery message will be sent.";
}

export async function adminUpdatePassword(_state: string, formData: FormData): Promise<string> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (passwordProblems(password) || password !== confirm) {
    return password === confirm ? passwordProblems(password) ?? GENERIC : "The passwords do not match.";
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "Your session has ended. Open the invitation or recovery message again.";
  const { data } = await supabase.auth.getUser();
  if (!data.user) return "Your session has ended. Open the invitation or recovery message again.";
  const staff = await currentStaffAccount();
  if (!staff) return "This account is not a staff account.";
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return GENERIC;
  const activated = await supabase.rpc("activate_own_staff_account");
  if (activated.error) return "The password was saved, but staff access could not be activated.";
  redirect("/admin");
}

export async function adminSignOut() {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/sign-in");
}

export async function inviteStaff(_state: string, formData: FormData): Promise<string> {
  const staff = await currentStaffAccount();
  if (staff?.status !== "active" || staff.role !== "admin") return "Administrator permission is required.";
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const displayName = String(formData.get("displayName") ?? "").trim();
  const role = String(formData.get("role") ?? "");
  if (!email.includes("@") || email.length > 254) return "Enter a valid email address.";
  if (!["admin", "moderator", "atlas_reviewer"].includes(role)) return "Choose a staff role.";
  if (displayName.length > 80) return "Display name is too long.";

  const supabase = await createSupabaseServerClient();
  const config = await publicSupabaseConfig();
  if (!supabase || !config) return "The staff invitation service is unavailable right now.";
  const session = await supabase.auth.getSession();
  const token = session.data.session?.access_token;
  if (!token) return "Your staff session has ended. Sign in again.";

  const site = await origin();
  const response = await fetch(`${config.url}/functions/v1/admin-staff`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: config.anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      displayName: displayName || null,
      role,
      redirectTo: `${site}/auth/callback?next=/admin/set-password`,
    }),
  });
  if (!response.ok) return "The invitation could not be sent. Check the address and try again.";
  revalidatePath("/admin/staff");
  return "If that address can be used, an invitation will be sent so the person can create a password.";
}

export async function disableStaff(_state: string, formData: FormData): Promise<string> {
  const staff = await currentStaffAccount();
  if (staff?.status !== "active" || staff.role !== "admin") return "Administrator permission is required.";
  const userId = String(formData.get("userId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return "Choose a staff account.";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The staff service is unavailable right now.";
  const result = await supabase.rpc("disable_staff_account", { p_user_id: userId });
  if (result.error) return "That staff account could not be disabled.";
  revalidatePath("/admin/staff");
  return "Staff access was disabled.";
}

function reviewNote(formData: FormData, minimum: number) {
  const note = String(formData.get("note") ?? "").replace(/\s+/g, " ").trim();
  if (note.length < minimum || note.length > 2000) throw new Error("note");
  return note;
}

export async function reviewCorrection(_state: string, formData: FormData): Promise<string> {
  const staff = await currentStaffAccount();
  if (staff?.status !== "active" || staff.role !== "admin") return "Administrator permission is required.";
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  try {
    const note = reviewNote(formData, 10);
    const supabase = await createSupabaseServerClient();
    if (!supabase) return "The review service is unavailable.";
    const result = await supabase.rpc("review_correction_request", { p_request_id: id, p_decision: decision, p_note: note });
    if (result.error) return "The correction decision could not be recorded.";
  } catch {
    return "Record a review note of at least 10 characters and a valid decision.";
  }
  revalidatePath("/admin");
  revalidatePath("/admin/corrections");
  return "The correction decision was recorded. Accepting a request does not by itself rewrite a locked record.";
}

export async function reviewRights(_state: string, formData: FormData): Promise<string> {
  const staff = await currentStaffAccount();
  if (staff?.status !== "active" || staff.role !== "admin") return "Administrator permission is required.";
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  try {
    const note = reviewNote(formData, 10);
    const supabase = await createSupabaseServerClient();
    if (!supabase) return "The review service is unavailable.";
    const result = await supabase.rpc("review_rights_request", { p_request_id: id, p_decision: decision, p_note: note });
    if (result.error) return "The rights decision could not be recorded.";
  } catch {
    return "Record a review note of at least 10 characters and a valid decision.";
  }
  revalidatePath("/admin");
  revalidatePath("/admin/rights");
  return "The rights decision was recorded. Completing a deletion request does not erase backups or another person's record.";
}

export async function reviewInquiry(_state: string, formData: FormData): Promise<string> {
  const staff = await currentStaffAccount();
  if (staff?.status !== "active" || staff.role !== "admin") return "Administrator permission is required.";
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The review service is unavailable.";
  const result = await supabase.rpc("review_contact_inquiry", { p_inquiry_id: id, p_status: status, p_note: note || null });
  if (result.error) return "The inquiry status could not be recorded.";
  revalidatePath("/admin");
  revalidatePath("/admin/inquiries");
  return "The inquiry status was recorded.";
}

export async function reviewResearch(_state: string, formData: FormData): Promise<string> {
  const staff = await currentStaffAccount();
  if (staff?.status !== "active" || staff.role !== "admin") return "Administrator permission is required.";
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The review service is unavailable.";
  const result = await supabase.rpc("review_research_access_request", { p_request_id: id, p_decision: decision });
  if (result.error) return "The research decision could not be recorded.";
  revalidatePath("/admin");
  revalidatePath("/admin/research");
  return "The research-access decision was recorded. Approval does not by itself open identifiable archive records.";
}
