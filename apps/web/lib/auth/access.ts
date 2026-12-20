import { safeNextPath } from "@/lib/archive/input";

const PRIVATE = ["/archive/record", "/archive/timeline", "/archive/consent", "/archive/rights", "/archive/review", "/archive/death-report", "/archive/contributions", "/archive/library", "/archive/family", "/archive/legacy"];

export function isPrivateArchivePath(pathname: string): boolean {
  return PRIVATE.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function isPublicAuthPath(pathname: string): boolean {
  return pathname === "/account/sign-in" || pathname === "/account/sign-up" || pathname === "/account/recover" || pathname === "/account/update-password";
}

/** Server and proxy share this decision. Client hiding is not the control. */
export function accessDecision(pathname: string, signedIn: boolean, requestedNext: string | null): { allow: true } | { allow: false; redirect: string } {
  if (isPrivateArchivePath(pathname) && !signedIn) {
    return { allow: false, redirect: `/account/sign-in?next=${encodeURIComponent(safeNextPath(pathname))}` };
  }
  if ((pathname === "/account/sign-in" || pathname === "/account/sign-up") && signedIn) {
    return { allow: false, redirect: safeNextPath(requestedNext) };
  }
  return { allow: true };
}
