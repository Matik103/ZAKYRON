import { currentStaffAccount, staffLandingPath } from "@/lib/admin/session";
import { safeAdminNextPath } from "@/lib/admin/host";
import { safeNextPath } from "@/lib/archive/input";

export function authNextPath(value: string | null) {
  if (value?.startsWith("/admin")) return safeAdminNextPath(value);
  return safeNextPath(value);
}

export function destinationForSession(requested: string, recovery: boolean, staffHome: string | null) {
  if (!staffHome) return recovery ? "/account/update-password" : requested;
  if (
    recovery ||
    requested === "/account/update-password" ||
    requested.startsWith("/admin/set-password") ||
    staffHome === "/admin/set-password"
  ) {
    return "/admin/set-password";
  }
  return staffHome;
}

export async function destinationAfterAuth(requested: string, recovery = false) {
  const staff = await currentStaffAccount();
  return destinationForSession(authNextPath(requested), recovery, staffLandingPath(staff));
}
