import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { accessDecision } from "@/lib/auth/access";
import { authCookieOptions, publicSupabaseConfig } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = await publicSupabaseConfig();
  if (!config) {
    const closed = accessDecision(request.nextUrl.pathname, false, null);
    if (!closed.allow) {
      const url = new URL(closed.redirect, request.url);
      url.searchParams.set("error", "unavailable");
      return NextResponse.redirect(url);
    }
    return response;
  }

  const supabase = createServerClient(config.url, config.anonKey, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  const decision = accessDecision(request.nextUrl.pathname, Boolean(data.user), request.nextUrl.searchParams.get("next"));
  if (!decision.allow) return NextResponse.redirect(new URL(decision.redirect, request.url));
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.svg|emblem.png).*)"],
};
