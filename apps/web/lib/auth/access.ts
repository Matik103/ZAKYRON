import { safeNextPath } from "@/lib/archive/input";
import { isAdminConsolePath, isAdminPublicPath, safeAdminNextPath } from "@/lib/admin/host";

const PRIVATE = ["/archive/record", "/archive/timeline", "/archive/consent", "/archive/rights", "/archive/review", "/archive/death-report", "/archive/contributions", "/archive/library", "/archive/family", "/archive/legacy"];

export function isPrivateArchivePath(pathname: string): boolean {
  if (pathname === "/archive/legacy/access" || pathname.startsWith("/archive/legacy/access/")) return false;
  return PRIVATE.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function isPublicAuthPath(pathname: string): boolean {
  return pathname === "/account/sign-in" || pathname === "/account/sign-up" || pathname === "/account/recover" || pathname === "/account/update-password" || pathname === "/auth/complete" || pathname === "/auth/callback" || pathname === "/auth/session" || isAdminPublicPath(pathname);
}

/** Server and proxy share this decision. Client hiding is not the control. */
export function accessDecision(
  pathname: string,
  signedIn: boolean,
  requestedNext: string | null,
  staffLanding: string | null = null,
): { allow: true } | { allow: false; redirect: string } {
  if (pathname === "/admin/sign-up" || pathname.startsWith("/admin/sign-up/")) {
    return { allow: false, redirect: "/admin/sign-in" };
  }
  if (isAdminConsolePath(pathname) && !signedIn) {
    return { allow: false, redirect: `/admin/sign-in?next=${encodeURIComponent(safeAdminNextPath(pathname))}` };
  }
  if (isPrivateArchivePath(pathname) && !signedIn) {
    return { allow: false, redirect: `/account/sign-in?next=${encodeURIComponent(safeNextPath(pathname))}` };
  }
  if (pathname === "/admin/sign-in" && signedIn) {
    return { allow: false, redirect: staffLanding === "/admin/set-password" ? "/admin/set-password" : safeAdminNextPath(requestedNext) };
  }
  if ((pathname === "/account/sign-in" || pathname === "/account/sign-up") && signedIn) {
    return { allow: false, redirect: staffLanding ?? safeNextPath(requestedNext) };
  }
  if (signedIn && staffLanding === "/admin/set-password" && pathname !== "/admin/set-password" && pathname !== "/admin/recover" && !pathname.startsWith("/auth/")) {
    return { allow: false, redirect: "/admin/set-password" };
  }
  if (signedIn && staffLanding === "/admin" && pathname === "/") {
    return { allow: false, redirect: "/admin" };
  }
  return { allow: true };
}
