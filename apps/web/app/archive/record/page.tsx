import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Human record",
  description: "How a human record distinguishes a person's account, supporting evidence, uncertainty, and correction.",
};

export default function RecordPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human record</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">A record is a description of a person, not a verdict on them.</h1>
      <div className="mt-6 max-w-2xl space-y-4 leading-relaxed">
        <p>The human record is the spine of the archive. It is designed to hold the details a person chooses to share about their life, and the status of those facts: told by them, told by someone else, supported by an institution, or drawn from a historical source. Those categories are not a ladder of worth. They are a way of being honest about how something came to be known.</p>
        <p>Birth, place, and life status belong in the record only when there is a clear reason to include them and a way to describe how certain the information is. A provisional record can exist without a government document. It is never presented as legal identity, and ZAKYRON would not issue the certificates that belong to civil authorities.</p>
        <p>People contradict themselves. Families disagree. Documents are wrong. A serious record keeps room for that. A correction must be possible, and the history of an important change should remain visible to the person concerned, without turning their private dispute into a public exhibit.</p>
        <p>What the record is not: a score, a medical chart, a citizenship file, or a complete portrait. No life fits in the fields designed to hold it. The discipline is to stop before the form starts inventing a person.</p>
      </div>
    </main>
  );
}
