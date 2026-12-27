import { redirect } from "next/navigation";
import { canAccessAdminPath, staffLandingPath, type StaffRole } from "@/lib/admin/nav";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export { staffLandingPath };

export type StaffAccount = {
  user_id: string;
  email: string;
  display_name: string | null;
  role: StaffRole;
  status: "invited" | "active" | "disabled";
};

export async function currentStaffAccount(): Promise<StaffAccount | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("current_staff_account");
  if (error || !data) return null;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;
  const account = row as StaffAccount;
  if (!account.user_id || !account.role || !account.status) return null;
  return account;
}

export async function requireStaffSession(pathname: string): Promise<StaffAccount> {
  const user = await currentUser();
  if (!user) redirect(`/admin/sign-in?next=${encodeURIComponent(pathname)}`);
  const staff = await currentStaffAccount();
  if (!staff) {
    const supabase = await createSupabaseServerClient();
    if (supabase) await supabase.auth.signOut();
    redirect("/admin/sign-in?error=staff");
  }
  if (staff.status === "invited") redirect("/admin/set-password");
  if (staff.status !== "active") redirect("/admin/sign-in?error=staff");
  if (!canAccessAdminPath(staff.role, pathname)) redirect("/admin");
  return staff;
}

/**
 * Privileged staff authorization must use the live staff-account row as its
 * source of truth. JWT app_metadata is a snapshot and can remain valid after
 * an administrator disables an account or changes its role.
 */
export async function staffMayModerate(): Promise<boolean> {
  const staff = await currentStaffAccount();
  return staff?.status === "active" && (staff.role === "admin" || staff.role === "moderator");
}

export async function staffMayReviewAtlas(): Promise<boolean> {
  const staff = await currentStaffAccount();
  return staff?.status === "active" && (staff.role === "admin" || staff.role === "atlas_reviewer");
}
