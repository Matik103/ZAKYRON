import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAdminHost, isAdminSurfacePath, mapAdminHostPath } from "@/lib/admin/host";
import { accessDecision } from "@/lib/auth/access";
import { authCookieOptions, publicSupabaseConfig } from "@/lib/supabase/config";

function requestHost(request: NextRequest) {
  return request.headers.get("x-forwarded-host") ?? request.headers.get("host");
}

function withAdminSurface(request: NextRequest, pathname: string, adminHost: boolean) {
  const headers = new Headers(request.headers);
  if (adminHost || isAdminSurfacePath(pathname)) headers.set("x-zakyron-admin", "1");
  else headers.delete("x-zakyron-admin");
  return headers;
}

function authCallbackRedirect(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const hasCode = request.nextUrl.searchParams.has("code");
  const hasToken = request.nextUrl.searchParams.has("token_hash");
  if ((!hasCode && !hasToken) || pathname === "/auth/callback") return null;
  const callback = request.nextUrl.clone();
  callback.pathname = "/auth/callback";
  if (!callback.searchParams.get("next")) callback.searchParams.set("next", "/account/update-password");
  return NextResponse.redirect(callback);
}

export async function proxy(request: NextRequest) {
  const pendingAuth = authCallbackRedirect(request);
  if (pendingAuth) return pendingAuth;

  const host = requestHost(request);
  const adminHost = isAdminHost(host);
  const mapped = adminHost ? mapAdminHostPath(request.nextUrl.pathname) : { pathname: request.nextUrl.pathname };
  if (mapped.redirect) {
    return NextResponse.redirect(new URL(mapped.redirect, request.url));
  }

  const url = request.nextUrl.clone();
  url.pathname = mapped.pathname;
  const rewrite = mapped.pathname !== request.nextUrl.pathname;
  const requestHeaders = withAdminSurface(request, mapped.pathname, adminHost);
  let response = rewrite
    ? NextResponse.rewrite(url, { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } });

  const config = await publicSupabaseConfig();
  if (!config) {
    const closed = accessDecision(mapped.pathname, false, null);
    if (!closed.allow) {
      const closedUrl = new URL(closed.redirect, request.url);
      closedUrl.searchParams.set("error", "unavailable");
      return NextResponse.redirect(closedUrl);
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
        response = rewrite
          ? NextResponse.rewrite(url, { request: { headers: requestHeaders } })
          : NextResponse.next({ request: { headers: requestHeaders } });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  let staffLanding: string | null = null;
  if (data.user) {
    const staffResult = await supabase.rpc("current_staff_account");
    const staffRow = Array.isArray(staffResult.data) ? staffResult.data[0] : staffResult.data;
    if (staffRow && typeof staffRow === "object" && "status" in staffRow) {
      const status = (staffRow as { status?: string }).status;
      staffLanding = status === "invited" ? "/admin/set-password" : status === "active" ? "/admin" : null;
    }
  }
  const decision = accessDecision(mapped.pathname, Boolean(data.user), request.nextUrl.searchParams.get("next"), staffLanding);
  if (!decision.allow) return NextResponse.redirect(new URL(decision.redirect, request.url));
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|icon-192.png|icon-512.png|apple-icon|apple-icon.png|apple-touch-icon|apple-touch-icon.png|apple-touch-icon-precomposed.png|emblem.png|manifest.webmanifest).*)"],
};
