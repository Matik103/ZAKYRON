import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FamilyWorkspace } from "@/components/family-workspace";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Family and connections",
  description: "Why family relationships provide context, not automatic access to another person's archive.",
};

export default function FamilyPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Family and connections</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">A family is part of a life. It is not a key to it.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">You can keep private family connections on your own record. A relationship does not open another person&apos;s private history, and this page cannot send an invitation.</p>
      <Suspense fallback={<p className="mt-8 text-sm">Loading your family connections…</p>}>
        <FamilySession />
      </Suspense>
      <div className="mt-10 max-w-2xl space-y-4 leading-relaxed">
        <p>People are intelligible through the people beside them. A human archive that ignores kinship, partnership, and care leaves out important parts of a life. The mistake is to treat that kinship as permission. Being someone&apos;s child, parent, spouse, or sibling does not open their private history.</p>
        <p>Sharing is governed item by item. A letter might be shown and a medical note withheld. A photograph might be kept for one person and closed to another. The person who owns the material can see who has access and change those permissions. Disputes would need a way to be heard without handing the archive to whoever speaks first.</p>
        <p>Children require a stricter rule. A guardian may have a duty of care, but a child is not a parent&apos;s content. Age-appropriate limits, and a path for the child to take hold of their own record, are part of the design rather than a later patch. No one in a vulnerable position should be pressed to contribute so that a family story looks complete.</p>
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
  return (
    <FamilyWorkspace
      hasRecord={Boolean(record)}
      relationships={relationships.map((item) => ({
        id: item.id,
        relationship: item.relationship_label,
        person: item.related_person_label ?? "Not named",
        createdAt: item.created_at,
      }))}
    />
  );
}
