import { Suspense } from "react";

export function AdminPage({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<p className="text-sm text-slate">Loading review queue…</p>}>{children}</Suspense>;
}
