import { NextResponse, type NextRequest } from "next/server";
import { safeAdminNextPath } from "@/lib/admin/host";
import { currentStaffAccount, staffLandingPath } from "@/lib/admin/session";
import { safeNextPath } from "@/lib/archive/input";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const OTP_TYPES = new Set(["signup", "invite", "magiclink", "recovery", "email", "email_change"]);

function nextPath(value: string | null) {
  if (value?.startsWith("/admin")) return safeAdminNextPath(value);
  return safeNextPath(value);
}

async function destinationAfterAuth(requested: string) {
  const staffHome = staffLandingPath(await currentStaffAccount());
  if (!staffHome) return requested;
  if (requested === "/account/update-password" || requested.startsWith("/admin/set-password") || staffHome === "/admin/set-password") {
    return "/admin/set-password";
  }
  return staffHome;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const next = nextPath(url.searchParams.get("next"));
  const failed = next.startsWith("/admin") ? "/admin/sign-in?error=expired" : "/account/sign-in?error=expired";
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const unavailable = next.startsWith("/admin") ? "/admin/sign-in?error=unavailable" : "/account/sign-in?error=unavailable";
    return NextResponse.redirect(new URL(unavailable, url.origin));
  }

  const code = url.searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(await destinationAfterAuth(next), url.origin));
  }

  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  if (tokenHash && type && OTP_TYPES.has(type)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "signup" | "invite" | "magiclink" | "recovery" | "email" | "email_change",
    });
    if (!error) return NextResponse.redirect(new URL(await destinationAfterAuth(next), url.origin));
  }

  return NextResponse.redirect(new URL(failed, url.origin));
}
