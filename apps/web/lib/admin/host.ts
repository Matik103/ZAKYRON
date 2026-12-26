const ADMIN_HOSTS = new Set([
  "admin.zakyron.org",
  "admin.localhost",
  "admin.127.0.0.1",
]);

export const ADMIN_PUBLIC_PATHS = ["/admin/sign-in", "/admin/recover", "/admin/set-password"] as const;

export function hostnameOnly(host: string | null | undefined): string {
  return (host ?? "").split(":")[0]?.trim().toLowerCase() ?? "";
}

export function isAdminHost(host: string | null | undefined): boolean {
  const name = hostnameOnly(host);
  return ADMIN_HOSTS.has(name) || name.startsWith("admin.localhost");
}

export function isAdminPublicPath(pathname: string): boolean {
  return ADMIN_PUBLIC_PATHS.some((path) => pathname === path);
}

export function isAdminConsolePath(pathname: string): boolean {
  return pathname === "/admin" || (pathname.startsWith("/admin/") && !isAdminPublicPath(pathname));
}

export function isAdminSurfacePath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/** Map admin.zakyron.org paths onto the internal /admin routes. */
export function mapAdminHostPath(pathname: string): { pathname: string; redirect?: string } {
  if (pathname.startsWith("/_next") || pathname.startsWith("/auth") || pathname === "/favicon.ico" || pathname === "/icon.svg" || pathname === "/icon-192.png" || pathname === "/icon-512.png" || pathname === "/apple-icon" || pathname === "/apple-icon.png" || pathname === "/apple-touch-icon" || pathname === "/apple-touch-icon.png" || pathname === "/apple-touch-icon-precomposed.png" || pathname === "/emblem.png" || pathname === "/manifest.webmanifest") {
    return { pathname };
  }
  if (pathname === "/account/sign-up" || pathname.startsWith("/account/sign-up/")) {
    return { pathname: "/admin/sign-in", redirect: "/admin/sign-in" };
  }
  if (pathname === "/account/sign-in") return { pathname: "/admin/sign-in", redirect: "/admin/sign-in" };
  if (pathname === "/account/recover") return { pathname: "/admin/recover", redirect: "/admin/recover" };
  if (pathname === "/account/update-password") return { pathname: "/admin/set-password", redirect: "/admin/set-password" };
  if (pathname === "/" || pathname === "") return { pathname: "/admin" };
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return { pathname };
  if (pathname === "/sign-in") return { pathname: "/admin/sign-in" };
  if (pathname === "/recover") return { pathname: "/admin/recover" };
  if (pathname === "/set-password") return { pathname: "/admin/set-password" };
  return { pathname: `/admin${pathname}` };
}

export function safeAdminNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return "/admin";
  }
  if (value === "/admin" || value.startsWith("/admin/")) return value;
  return "/admin";
}
