import { NextResponse, type NextRequest } from "next/server";
import { authNextPath, destinationAfterAuth } from "@/lib/auth/destination";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const OTP_TYPES = new Set(["signup", "invite", "magiclink", "recovery", "email", "email_change"]);

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const next = authNextPath(url.searchParams.get("next"));
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const unavailable = next.startsWith("/admin") ? "/admin/sign-in?error=unavailable" : "/account/sign-in?error=unavailable";
    return NextResponse.redirect(new URL(unavailable, url.origin));
  }

  const code = url.searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const recovery = url.searchParams.get("type") === "recovery" || next === "/account/update-password" || next.startsWith("/admin/set-password");
      return NextResponse.redirect(new URL(await destinationAfterAuth(next, recovery), url.origin));
    }
  }

  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  if (tokenHash && type && OTP_TYPES.has(type)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "signup" | "invite" | "magiclink" | "recovery" | "email" | "email_change",
    });
    if (!error) {
      const recovery = type === "recovery" || type === "invite" || next === "/account/update-password" || next.startsWith("/admin/set-password");
      return NextResponse.redirect(new URL(await destinationAfterAuth(next, recovery), url.origin));
    }
  }

  const complete = new URL("/auth/complete", url.origin);
  if (url.searchParams.get("next")) complete.searchParams.set("next", url.searchParams.get("next") ?? "");
  return NextResponse.redirect(complete);
}
