import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountConsent } from "@/components/account-consent";
import { ConsentWorkspace } from "@/components/consent-workspace";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Consent and privacy",
  description: "Why every use of a personal archive requires its own understandable choice.",
};

export default function ConsentPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Consent and privacy</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">One yes should not unlock a life.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Every optional permission starts as no. Export and deletion are separate actions on <Link href="/archive/rights" className="text-navy underline decoration-gold underline-offset-4">Your rights</Link>.</p>
      <Suspense fallback={<p className="mt-8 text-sm">Loading your choices…</p>}>
        <ConsentSession />
      </Suspense>
      <div className="mt-10 max-w-2xl space-y-4 leading-relaxed">
        <p>People agree to things they do not understand when the choices are bundled. An archive that asks for a single permission is asking for too much. Keeping a private history, letting a relative see a letter, allowing a study, holding a health detail, saving a recording, and deciding what remains after death are different acts. Each needs its own explanation and its own answer.</p>
        <p>Every optional permission starts as no. Research would not be inferred from the decision to preserve. A wish to be remembered by one&apos;s family would not authorise a generated likeness. Health information would never ride along with a story. Withdrawal of an optional choice has to be possible, and the person has to be told, before they contribute, what deletion can and cannot undo.</p>
        <p>Consent is also not the whole of the law. Some duties of an archive may rest on other grounds, and those grounds have to be named rather than disguised as agreement. The fuller account of that duty is on the <Link href="/privacy" className="text-navy underline decoration-gold underline-offset-4">privacy</Link> page. This page is only the shape of the choice: separate, specific, and capable of being refused.</p>
      </div>
    </main>
  );
}

async function ConsentSession() {
  const user = await currentUser();
  const supabase = user ? await createSupabaseServerClient() : null;
  const [recordResult, accountResult] = supabase && user
    ? await Promise.all([
        supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle(),
        supabase.from("user_consents").select("consent_type, status, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      ])
    : [null, null];
  const record = recordResult?.data ?? null;
  const history = supabase && record
    ? (await supabase.from("consent_grants").select("purpose, decision, decided_at").eq("record_id", record.id).order("decided_at", { ascending: false })).data ?? []
    : [];
  const current: Record<string, string> = {};
  for (const row of history) {
    if (!current[row.purpose]) current[row.purpose] = row.decision;
  }
  const accountRows = accountResult?.data ?? [];
  const account: Record<string, string> = {};
  for (const row of accountRows) {
    if (!account[row.consent_type]) account[row.consent_type] = row.status;
  }
  if (!user) redirect("/account/sign-in?next=%2Farchive%2Fconsent");
  return (
    <>
      <AccountConsent current={account} />
      {record ? <ConsentWorkspace current={current} /> : <p className="mt-8 text-sm"><Link href="/archive/record" className="text-navy underline decoration-gold underline-offset-4">Create your provisional record</Link> before recording a decision about that record. An account does not create one for you.</p>}
    </>
  );
}
