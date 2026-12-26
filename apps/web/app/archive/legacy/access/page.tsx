import type { Metadata } from "next";
import { LegacyAccessClient } from "@/components/legacy-access-client";

export const metadata: Metadata = {
  title: "Entrusted archive records · ZAKYRON",
  robots: { index: false, follow: false, noarchive: true },
};

export default async function LegacyAccessPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <main className="mx-auto max-w-4xl px-6 py-14">
      <p className="text-xs uppercase tracking-[0.14em] text-gold-deep">ZAKYRON · Legacy & Continuity</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">A story entrusted to you.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-slate">A private archive owner has designated you to receive selected original material. Access is limited to the specific records they chose.</p>
      {/^[0-9a-f]{64}$/.test(token) ? <LegacyAccessClient token={token} /> : <p className="mt-8 text-sm text-slate">This link is incomplete or invalid. Please use the full link from the original ZAKYRON email.</p>}
    </main>
  );
}
