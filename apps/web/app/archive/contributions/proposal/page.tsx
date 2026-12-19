import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ProposalComposer } from "@/components/proposal-composer";
import { currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Develop a proposal",
  description: "Create a structured proposal for Human Perspectives.",
};

export default function NewProposalPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <Link href="/archive/contributions" className="text-sm text-navy underline decoration-gold underline-offset-4">← My Contributions</Link>
      <Suspense fallback={<p className="mt-8 text-sm text-slate">Checking your account…</p>}>
        <ProposalSession />
      </Suspense>
    </main>
  );
}

async function ProposalSession() {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions/proposal");
  return <ProposalComposer />;
}
