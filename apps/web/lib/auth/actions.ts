"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { safeNextPath } from "@/lib/archive/input";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const GENERIC = "Those details could not be used. Check them and try again.";

async function origin() {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "https";
  if (!host) return "https://zakyron.vercel.app";
  return `${proto}://${host}`;
}

export async function signUp(_state: string, formData: FormData): Promise<string> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (!email.includes("@") || password.length < 8 || password !== confirm) return GENERIC;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The archive sign-in service is unavailable right now.";
  const site = await origin();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${site}/auth/callback?next=/archive/record` },
  });
  if (error) return GENERIC;
  redirect("/account/sign-in?notice=check-email");
}

export async function signIn(_state: string, formData: FormData): Promise<string> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? ""));
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "The archive sign-in service is unavailable right now.";
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return GENERIC;
  redirect(next);
}

export async function recoverPassword(_state: string, formData: FormData): Promise<string> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@")) return GENERIC;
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
  if (password.length < 8 || password !== confirm) return GENERIC;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "Your session has ended. Request a new recovery message.";
  const { data } = await supabase.auth.getUser();
  if (!data.user) return "Your session has ended. Request a new recovery message.";
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return GENERIC;
  redirect("/archive/record");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/account/sign-in");
}
