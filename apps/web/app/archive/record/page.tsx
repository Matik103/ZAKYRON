import type { Metadata } from "next";
import { RecordActions } from "@/components/record-actions";
import { samplePerson } from "@/lib/content";

export const metadata: Metadata = { title: "Human record" };

const fields = [
  ["Display name", samplePerson.displayName],
  ["Evidence", samplePerson.evidence],
  ["Life status", samplePerson.status],
  ["Birth", samplePerson.birth],
  ["Place", samplePerson.place],
  ["Internal preview id", samplePerson.identifier],
  ["Government document", "Not collected"],
] as const;

export default function RecordPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Human record</p>
      <h1 className="mt-3 text-4xl text-navy">{samplePerson.displayName}</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">
        A provisional record can exist without a government identity document. This one is a sample. The identifier is not a real key and does not encode a personal attribute.
      </p>
      <dl className="mt-8 border-t border-line">
        {fields.map(([label, value]) => (
          <div key={label} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[12rem_1fr]">
            <dt className="text-sm text-slate">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8">
        <RecordActions />
      </div>
    </main>
  );
}
