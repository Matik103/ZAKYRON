import type { Metadata } from "next";
import { RecordActions } from "@/components/record-actions";

export const metadata: Metadata = { title: "Human record" };

const fields = [
  ["Record status", "Not created"],
  ["Evidence status", "Not assessed"],
  ["Life status", "Not recorded"],
  ["Birth information", "Not collected"],
  ["Place information", "Not collected"],
  ["Government identity document", "Not requested or collected"],
] as const;

export default function RecordPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Human record</p>
      <h1 className="mt-3 text-4xl text-navy">A record should describe what is known—and what is not.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">This page explains the proposed record structure. No account or individual record has been created. A future record may begin as provisional without a government document; evidence and verification status would remain explicit and reviewable.</p>
      <dl className="mt-8 border-t border-line">
        {fields.map(([label, value]) => <div key={label} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[13rem_1fr]"><dt className="text-sm text-slate">{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <section className="mt-8 border-l-2 border-gold pl-5">
        <h2 className="text-xl text-navy">Evidence is not all-or-nothing</h2>
        <p className="mt-2 leading-relaxed">A future system would distinguish self-confirmed details, reported events, institutionally verified information, and historically documented material. Conflicting information should be reviewable and corrected with an audit trail, not silently overwritten.</p>
      </section>
      <div className="mt-8"><RecordActions /></div>
    </main>
  );
}
