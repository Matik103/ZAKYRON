export type StaffRole = "admin" | "moderator" | "atlas_reviewer";

export const adminNavigation = [
  { href: "/admin", label: "Overview", roles: ["admin", "moderator", "atlas_reviewer"] },
  { href: "/admin/perspectives", label: "Perspectives", roles: ["admin", "moderator"] },
  { href: "/admin/atlas", label: "Atlas review", roles: ["admin", "atlas_reviewer"] },
  { href: "/admin/corrections", label: "Corrections", roles: ["admin"] },
  { href: "/admin/rights", label: "Rights requests", roles: ["admin"] },
  { href: "/admin/inquiries", label: "Correspondence", roles: ["admin"] },
  { href: "/admin/research", label: "Research access", roles: ["admin"] },
  { href: "/admin/staff", label: "Staff", roles: ["admin"] },
] as const;

export function adminLinksFor(role: StaffRole) {
  return adminNavigation.filter((item) => (item.roles as readonly string[]).includes(role));
}

export function staffLandingPath(staff: { status: string } | null): string | null {
  if (!staff) return null;
  if (staff.status === "invited") return "/admin/set-password";
  if (staff.status === "active") return "/admin";
  return null;
}

export function canAccessAdminPath(role: StaffRole, pathname: string): boolean {
  if (pathname === "/admin") return true;
  const match = adminNavigation.find((item) => item.href !== "/admin" && (pathname === item.href || pathname.startsWith(`${item.href}/`)));
  if (!match) return role === "admin";
  return (match.roles as readonly string[]).includes(role);
}
