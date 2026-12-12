import type { Metadata } from "next";
import { LocalNoticeForm } from "@/components/local-notice-form";
import { samplePerson } from "@/lib/content";

export const metadata: Metadata = { title: "Family and connections" };

export default function FamilyPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Family and connections</p>
      <h1 className="mt-3 text-4xl text-navy">A connection is not access.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">
        Naming a relationship would not open a record. Access stays off until a specific permission is chosen.
      </p>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {samplePerson.family.map((person) => (
          <li key={person.id} className="grid gap-1 py-4 sm:grid-cols-3">
            <p className="text-navy">{person.name}</p>
            <p>{person.relation}</p>
            <p className="text-sm text-slate">{person.access}</p>
          </li>
        ))}
      </ul>
      <section className="mt-10 max-w-xl">
        <h2 className="text-2xl text-navy">Invite someone</h2>
        <p className="mt-2 text-sm leading-relaxed">The invitation is not delivered.</p>
        <div className="mt-4">
          <LocalNoticeForm
            submitLabel="Send invite"
            heldMessage="No invitation was sent. Family access is not operational."
            fields={[
              { name: "name", label: "Name" },
              { name: "relation", label: "Relationship" },
            ]}
          />
        </div>
      </section>
    </main>
  );
}
