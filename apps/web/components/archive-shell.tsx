"use client";

import { usePathname } from "next/navigation";

export function ArchiveShell({
  navigation,
  children,
}: {
  navigation: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  if (pathname === "/archive/legacy/access" || pathname.startsWith("/archive/legacy/access/")) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-6 py-12 md:grid-cols-[200px_minmax(0,1fr)]">
      {navigation}
      <div>{children}</div>
    </div>
  );
}
