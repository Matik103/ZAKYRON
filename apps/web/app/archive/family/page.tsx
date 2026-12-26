import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FamilyWorkspace } from "@/components/family-workspace";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Family and connections",
  description: "Private family notes stay on your record. Trusted-recipient releases are a separate Legacy & Continuity choice.",
};

export default function FamilyPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Family and connections</p>
      <h1 className="mt-3 max-w-3xl text-4xl leading-tight text-navy md:text-5xl">A family is part of a life. It is not a key to it.</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate">
        Keep private family connections on your own record. A relationship does not open another person&apos;s history, send an invitation, or release your archive.
      </p>
      <Suspense fallback={<p className="mt-8 text-sm">Loading your family connections…</p>}>
        <FamilySession />
      </Suspense>
      <div className="mt-10 max-w-3xl space-y-4 leading-relaxed text-slate">
        <p>People are intelligible through the people beside them. Kinship, partnership, and care belong in a human archive. The mistake is to treat that kinship as permission. Being someone&apos;s child, parent, spouse, or sibling does not open their private history.</p>
        <p>Sharing stays item by item, and only through a choice you make. Legacy & Continuity is where a trusted recipient may later open selected original records, under conditions you set. A family note on this page does not create that designation.</p>
        <p>Children require a stricter rule. A guardian may have a duty of care, but a child is not a parent&apos;s content. No one should be pressed to contribute so that a family story looks complete.</p>
      </div>
    </main>
  );
}

async function FamilySession() {
  const user = await currentUser();
  const supabase = user ? await createSupabaseServerClient() : null;
  if (!user) redirect("/account/sign-in?next=%2Farchive%2Ffamily");
  if (!supabase) return <p className="mt-8 text-sm">Family connections are temporarily unavailable.</p>;

  const record = (await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle()).data;
  const relationships = record
    ? (await supabase.from("record_relationships").select("id, relationship_label, related_person_label, created_at").eq("record_id", record.id).order("created_at", { ascending: false })).data ?? []
    : [];

  let continuityAvailable = false;
  let remembranceGranted = false;
  let preservationGranted = false;
  let recipients: Array<{ id: string; fullName: string; relationship: string | null; status: string }> = [];

  if (record) {
    const [consentHistory, recipientRows] = await Promise.all([
      supabase.from("consent_grants").select("purpose, decision, decided_at").eq("record_id", record.id).in("purpose", ["legacy_preserve", "legacy_remember"]).order("decided_at", { ascending: false }).order("id", { ascending: false }),
      supabase.from("legacy_recipients").select("id, full_name, relationship_label, status").eq("record_id", record.id).eq("owner_user_id", user.id).order("created_at", { ascending: false }),
    ]);
    continuityAvailable = !recipientRows.error && !consentHistory.error;
    if (continuityAvailable) {
      const current: Record<string, string> = {};
      for (const row of consentHistory.data ?? []) if (!current[row.purpose]) current[row.purpose] = row.decision;
      remembranceGranted = current.legacy_remember === "granted";
      preservationGranted = current.legacy_preserve === "granted";
      recipients = (recipientRows.data ?? []).map((row) => ({
        id: row.id,
        fullName: row.full_name,
        relationship: row.relationship_label,
        status: row.status,
      }));
    }
  }

  return (
    <FamilyWorkspace
      hasRecord={Boolean(record)}
      relationships={relationships.map((item) => ({
        id: item.id,
        relationship: item.relationship_label,
        person: item.related_person_label ?? "Not named",
        createdAt: item.created_at,
      }))}
      continuityAvailable={continuityAvailable}
      remembranceGranted={remembranceGranted}
      preservationGranted={preservationGranted}
      recipients={recipients}
    />
  );
}
