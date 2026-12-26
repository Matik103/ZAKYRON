"use client";

import Link from "next/link";
import { useActionState } from "react";
import { deleteFamilyRelationship, saveFamilyRelationship } from "@/lib/archive/actions";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2";

export function FamilyWorkspace({
  hasRecord,
  relationships,
  continuityAvailable,
  remembranceGranted,
  preservationGranted,
  recipients,
}: {
  hasRecord: boolean;
  relationships: Array<{ id: string; relationship: string; person: string; createdAt: string }>;
  continuityAvailable: boolean;
  remembranceGranted: boolean;
  preservationGranted: boolean;
  recipients: Array<{ id: string; fullName: string; relationship: string | null; status: string }>;
}) {
  const [message, save, pending] = useActionState(saveFamilyRelationship, "");

  if (!hasRecord) {
    return (
      <aside className="mt-8 max-w-3xl border border-line bg-white px-5 py-5 text-sm leading-relaxed">
        <p className="font-medium text-navy">Create your record first</p>
        <p className="mt-2">Family connections are stored privately with your own record. They do not open anyone else&apos;s history.</p>
        <p className="mt-4"><Link href="/archive/record" className="inline-flex min-h-11 items-center bg-navy px-4 text-ivory">Create your record</Link></p>
      </aside>
    );
  }

  const activeRecipients = recipients.filter((person) => person.status === "active");

  return (
    <div className="mt-8 space-y-8">
      <section className="grid gap-4 md:grid-cols-2">
        <div className="border border-line bg-white p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">Private notes</p>
          <h2 className="mt-2 text-xl text-navy">Family connections</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate">Record who belongs beside your life. These notes stay on your record and do not notify anyone.</p>
        </div>
        <div className="border border-line bg-white p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">Later access</p>
          <h2 className="mt-2 text-xl text-navy">Trusted recipients</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate">A trusted recipient is named only in Legacy & Continuity, with an email and a specific release instruction. A family relationship is not enough.</p>
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <form action={save} className="space-y-4 border border-line bg-white px-5 py-5 md:px-6">
            <h2 className="text-2xl text-navy">Record a private connection</h2>
            <p className="text-sm leading-relaxed text-slate">This note stays on your record. It does not invite anyone, search for another person, or open their archive.</p>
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
        </div>

        <aside className="border border-line bg-white px-5 py-5 md:px-6">
          <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">Legacy & Continuity</p>
          <h2 className="mt-2 text-2xl text-navy">Who may later receive selected records?</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate">
            Designating a trusted recipient does not grant access now, transfer ownership, or create a legal will. Release waits for the conditions you set and your latest consent.
          </p>
          {!continuityAvailable ? (
            <p className="mt-5 text-sm leading-relaxed text-slate">Continuity designations are managed on the Legacy & Continuity page. This family page cannot show them until that record is available.</p>
          ) : (
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3 border-t border-line pt-3">
                <dt className="text-slate">Legacy remembrance</dt>
                <dd className="text-navy">{remembranceGranted ? "Granted" : "Off"}</dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-line pt-3">
                <dt className="text-slate">Legacy preservation</dt>
                <dd className="text-navy">{preservationGranted ? "Granted" : "Off"}</dd>
              </div>
              <div className="border-t border-line pt-3">
                <dt className="text-slate">Active trusted recipients</dt>
                <dd className="mt-2 text-navy">{activeRecipients.length === 0 ? "None designated" : `${activeRecipients.length} designated`}</dd>
                {activeRecipients.length ? (
                  <ul className="mt-3 space-y-2">
                    {activeRecipients.map((person) => (
                      <li key={person.id}>
                        <span className="font-medium text-navy">{person.fullName}</span>
                        {person.relationship ? <span className="text-slate"> · {person.relationship}</span> : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </dl>
          )}
          <p className="mt-6">
            <Link href="/archive/legacy" className="inline-flex min-h-11 items-center bg-navy px-4 text-sm text-ivory">Open Legacy & Continuity</Link>
          </p>
          <p className="mt-4 text-sm leading-relaxed text-slate">
            Death-based release requires both preservation and remembrance. A death report, inactivity, or a message from a relative never opens the archive. Incapacity and emergency access remain disabled.
          </p>
        </aside>
      </section>
    </div>
  );
}
