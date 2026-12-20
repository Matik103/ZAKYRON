"use client";

import Link from "next/link";
import { useActionState } from "react";
import { deleteFamilyRelationship, saveFamilyRelationship } from "@/lib/archive/actions";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2";

export function FamilyWorkspace({
  hasRecord,
  relationships,
}: {
  hasRecord: boolean;
  relationships: Array<{ id: string; relationship: string; person: string; createdAt: string }>;
}) {
  const [message, save, pending] = useActionState(saveFamilyRelationship, "");

  if (!hasRecord) {
    return (
      <aside className="mt-8 max-w-2xl border border-line bg-white px-5 py-4 text-sm leading-relaxed">
        <p className="font-medium text-navy">Create your record first</p>
        <p className="mt-2">Family connections are stored privately with your own record. They do not open anyone else&apos;s history.</p>
        <p className="mt-4"><Link href="/archive/record" className="inline-flex min-h-11 items-center bg-navy px-4 text-ivory">Create your record</Link></p>
      </aside>
    );
  }

  return (
    <section className="mt-8 max-w-2xl">
      <form action={save} className="space-y-4 border border-line bg-white px-5 py-4">
        <h2 className="text-2xl text-navy">Record a private connection</h2>
        <p className="text-sm leading-relaxed">This note stays on your record. It does not invite anyone, search for another person, or open their archive.</p>
        <label className="block text-sm text-navy">
          Relationship
          <input name="relationship" required minLength={2} maxLength={80} placeholder="Parent, sibling, partner, carer" className={field} />
        </label>
        <label className="block text-sm text-navy">
          Name or description
          <input name="person" required minLength={1} maxLength={120} className={field} />
        </label>
        <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Saving…" : "Save private connection"}</button>
        {message ? <p role="status" className="text-sm leading-relaxed">{message}</p> : null}
      </form>
      <div className="mt-8">
        <h2 className="text-2xl text-navy">Your private connections</h2>
        {relationships.length === 0 ? <p className="mt-3 text-sm text-slate">No family connection has been recorded yet.</p> : (
          <ul className="mt-4 space-y-3">
            {relationships.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 border border-line bg-white px-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-navy">{item.relationship}</p>
                  <p className="mt-1">{item.person}</p>
                  <p className="mt-1 text-slate">{item.createdAt.slice(0, 10)}</p>
                </div>
                <form action={deleteFamilyRelationship}>
                  <input type="hidden" name="relationshipId" value={item.id} />
                  <button type="submit" className="min-h-11 border border-navy px-4 text-navy">Remove</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
