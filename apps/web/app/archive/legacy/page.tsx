import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LegacyWorkspace } from "@/components/legacy-workspace";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Digital legacy",
  description: "What it means to leave original memories, and why a generated likeness is a different and heavier decision.",
};

export default function LegacyPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Digital legacy</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">Leave what you chose to leave. Do not leave a counterfeit of yourself.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">You can record preservation and remembrance choices for this account. Those choices do not name heirs, schedule later access, or create a generated likeness.</p>
      <Suspense fallback={<p className="mt-8 text-sm">Loading your legacy choices…</p>}>
        <LegacySession />
      </Suspense>
      <div className="mt-10 max-w-2xl space-y-4 leading-relaxed">
        <p>Legacy, in this archive, means original material that a person deliberately sets aside for a later time: a story, a photograph, a document, a recording, and a named sense of who may open it. It is optional. It is not the same as ordinary safekeeping, and it is not a research donation.</p>
        <p>Two decisions sit inside that idea, and they should never be collapsed. To preserve is to keep the original under rules the person understood. To remember is to let designated people open particular pieces later. Both can be declined. Neither creates a speaking stand-in for the dead.</p>
        <p>A generated likeness, if it is ever considered, would be a third decision, made in plain language, labelled as generated wherever it appeared, and bound by limits that prevent deception. It would not be consciousness, identity, or survival. ZAKYRON does not offer it. The refusal is part of the design, not a feature waiting to be switched on.</p>
        <p>The hardest part of legacy is time. Promises about storage have to survive changes of company, law, and staff. A wish that cannot be carried out should not be collected. Recording a choice here keeps the wish visible without pretending that later access is already operating.</p>
      </div>
    </main>
  );
}

async function LegacySession() {
  const user = await currentUser();
  const supabase = user ? await createSupabaseServerClient() : null;
  if (!user) redirect("/account/sign-in?next=%2Farchive%2Flegacy");
  if (!supabase) return <p className="mt-8 text-sm">Legacy choices are temporarily unavailable.</p>;
  const record = (await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle()).data;
  const history = record
    ? (await supabase.from("consent_grants").select("purpose, decision, decided_at").eq("record_id", record.id).order("decided_at", { ascending: false })).data ?? []
    : [];
  const current: Record<string, string> = {};
  for (const row of history) {
    if (!current[row.purpose]) current[row.purpose] = row.decision;
  }
  return <LegacyWorkspace hasRecord={Boolean(record)} current={current} />;
}
