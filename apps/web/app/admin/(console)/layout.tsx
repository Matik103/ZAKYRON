import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireStaffSession } from "@/lib/admin/session";

export default function AdminConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="px-6 py-16 text-sm">Loading staff workspace…</p>}>
      <AdminConsoleSession>{children}</AdminConsoleSession>
    </Suspense>
  );
}

async function AdminConsoleSession({ children }: { children: React.ReactNode }) {
  const staff = await requireStaffSession("/admin");
  return (
    <AdminShell role={staff.role} email={staff.email}>
      {children}
    </AdminShell>
  );
}
