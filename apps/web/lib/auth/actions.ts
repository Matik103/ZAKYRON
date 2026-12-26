"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { currentStaffAccount, staffLandingPath } from "@/lib/admin/session";
import { safeNextPath } from "@/lib/archive/input";
import { CHECK_EMAIL, normalizeEmail, optionalDisplayName, passwordProblems, registrationProblems } from "@/lib/auth/registration";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const GENERIC = "Those details could not be used. Check them and try again.";

async function origin() {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const local = host?.startsWith("localhost") || host?.startsWith("127.0.0.1");
  const proto = headerStore.get("x-forwarded-proto") ?? (local ? "http" : "https");
  if (!host) return "https://zakyron.vercel.app";
  return `${proto}://${host}`;
}

export async function signUp(_state: string, formData: FormData): Promise<string> {
  if (String(formData.get("company_website") ?? "").trim()) return CHECK_EMAIL;
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const problem = registrationProblems({
    email,
    password,
    confirm,
    termsAccepted: formData.get("terms") === "yes",
    displayName: String(formData.get("displayName") ?? ""),
  });
  if (problem) return problem;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The archive sign-in service is unavailable right now.";
  const site = await origin();
  let displayName: string | null = null;
  try {
    displayName = optionalDisplayName(String(formData.get("displayName") ?? ""));
  } catch {
    return "Display name is too long.";
  }
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${site}/auth/callback?next=/archive/record`,
      data: {
        display_name: displayName,
        terms_accepted: true,
        privacy_accepted: true,
      },
    },
  });
  if (error) {
    const detail = `${error.message} ${error.code ?? ""}`.toLowerCase();
    if (detail.includes("already") || detail.includes("registered") || detail.includes("exists")) return CHECK_EMAIL;
    if (error.status === 429 || detail.includes("rate")) return "Registration could not be completed right now. Try again later.";
    return GENERIC;
  }
  return CHECK_EMAIL;
}

export async function resendVerification(_state: string, formData: FormData): Promise<string> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!email.includes("@")) return "If this address is waiting for verification, another message will be sent.";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The archive sign-in service is unavailable right now.";
  const site = await origin();
  await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${site}/auth/callback?next=/archive/record` },
  });
  return "If this address is waiting for verification, another message will be sent.";
}

export async function signIn(_state: string, formData: FormData): Promise<string> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? ""));
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The archive sign-in service is unavailable right now.";
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return GENERIC;
  const staffHome = staffLandingPath(await currentStaffAccount());
  redirect(staffHome ?? next);
}

export async function recoverPassword(_state: string, formData: FormData): Promise<string> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!email.includes("@")) return "If an account can use that address, a recovery message will be sent.";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The archive sign-in service is unavailable right now.";
  const site = await origin();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${site}/auth/callback?next=/account/update-password`,
  });
  return "If an account can use that address, a recovery message will be sent.";
}

export async function updatePassword(_state: string, formData: FormData): Promise<string> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (passwordProblems(password) || password !== confirm) return password === confirm ? passwordProblems(password) ?? GENERIC : "The passwords do not match.";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "Your session has ended. Request a new recovery message.";
  const { data } = await supabase.auth.getUser();
  if (!data.user) return "Your session has ended. Request a new recovery message.";
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return GENERIC;
  const staff = await currentStaffAccount();
  if (staff?.status === "invited") {
    const activated = await supabase.rpc("activate_own_staff_account");
    if (activated.error) return "The password was saved, but staff access could not be activated.";
    redirect("/admin");
  }
  redirect(staffLandingPath(staff) ?? "/archive/record");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/account/sign-in");
}
