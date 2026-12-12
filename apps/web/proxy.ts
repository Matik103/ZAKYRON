import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/archive/input";
import { authCookieOptions, publicSupabaseConfig } from "@/lib/supabase/config";

const PRIVATE = /^\/archive\/(record|timeline|consent)(\/|$)/;

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = await publicSupabaseConfig();
  if (!config) {
    if (PRIVATE.test(request.nextUrl.pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = "/account/sign-in";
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
  if (PRIVATE.test(request.nextUrl.pathname) && !data.user) {
    const url = request.nextUrl.clone();
    url.pathname = "/account/sign-in";
    url.searchParams.set("next", safeNextPath(request.nextUrl.pathname));
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.svg|emblem.png).*)"],
};
