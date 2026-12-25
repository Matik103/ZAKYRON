"use client";

import { usePathname } from "next/navigation";
import { isAdminHost, isAdminSurfacePath } from "@/lib/admin/host";

export function useAdminSurface() {
  const pathname = usePathname();
  if (typeof window === "undefined") return isAdminSurfacePath(pathname);
  return isAdminHost(window.location.host) || isAdminSurfacePath(pathname);
}

export function AdminChrome({
  header,
  footer,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const adminSurface = useAdminSurface();
  return (
    <>
      {adminSurface ? null : header}
      {children}
      {adminSurface ? null : footer}
    </>
  );
}
