import type { Metadata } from "next";
import { LocalNoticeForm } from "@/components/local-notice-form";

export const metadata: Metadata = { title: "Family and connections" };

export default function FamilyPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Family and connections</p>
      <h1 className="mt-3 text-4xl text-navy">A relationship is not permission.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Family connections may help preserve context across generations, but they must never create automatic access to another person&apos;s private record. Every shared item needs a clear owner, audience, and permission that can be reviewed.</p>
      <section className="mt-8 border border-dashed border-line p-7">
        <p className="text-sm text-gold-deep">No connections</p>
        <h2 className="mt-2 text-2xl text-navy">No family members are linked.</h2>
        <p className="mt-3 leading-relaxed">There is no account or relationship record in this preview. No invitation can be sent and no other person&apos;s information should be entered here.</p>
      </section>
      <section className="mt-10 max-w-xl">
        <h2 className="text-2xl text-navy">Family access principles</h2>
        <ul className="mt-3 space-y-2 leading-relaxed"><li>Being related does not grant access by default.</li><li>Permissions apply to selected items, not an entire person&apos;s life.</li><li>Children require age-appropriate protections and a path to control their own records.</li><li>Disputes and corrections must have a fair review process.</li></ul>
      </section>
      <section className="mt-10 max-w-xl">
        <h2 className="text-2xl text-navy">Invitation interface preview</h2>
        <p className="mt-2 text-sm leading-relaxed">This local form does not send or store an invitation.</p>
        <div className="mt-4"><LocalNoticeForm submitLabel="Preview invitation" heldMessage="No invitation was sent. Family access is not operational." fields={[{ name: "name", label: "Display name (do not enter a real person's details)" }, { name: "relation", label: "Relationship (illustrative only)" }]} /></div>
      </section>
    </main>
  );
}
