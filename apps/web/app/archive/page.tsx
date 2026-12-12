import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Human Archive",
  description: "The principles guiding ZAKYRON&apos;s work to preserve personal histories with dignity, evidence, privacy, and individual choice.",
};

export default function ArchiveOverviewPage() {
  return (
    <main>
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Human Archive</p>
        <h1 className="mt-3 max-w-3xl text-4xl text-navy md:text-5xl">A life should be able to outlast the people who remember it.</h1>
        <div className="mt-6 max-w-3xl space-y-4 leading-relaxed">
          <p>Most of what a person was does not enter an official file. The work of a day, the voice of a parent, the reason a family moved, the name of a place that no longer exists: these are the materials of a human archive. ZAKYRON exists to make that overlooked history worthy of preservation—with context and respect for the person whose life it represents.</p>
          <p>The Human Archive is grounded in a simple principle: a person must remain the first authority over the story they choose to share. A record should leave room for memory, evidence, disagreement, correction, and uncertainty. A missing document is not a missing life. A government paper is not the measure of a person&apos;s worth.</p>
          <p>A human record, a life timeline, a personal archive, family relationships, consent, and digital legacy each raise different questions. The pages in this section explain the standards that must govern those responsibilities. They are institutional principles, not a claim that every archive function is currently available as a public service.</p>
        </div>
        <aside className="mt-10 max-w-3xl border-l-2 border-gold bg-[#eee8dc] px-5 py-4">
          <p className="font-medium text-navy">A clear boundary</p>
          <p className="mt-2 text-sm leading-relaxed">The public website does not currently accept personal records, photographs, recordings, health information, or family histories for the Human Archive. Do not send sensitive personal material through the contact form. A secure archive service must be operational, tested, and governed before contributions are invited.</p>
        </aside>
        <p className="mt-8 max-w-3xl leading-relaxed">The archive&apos;s governing standards are dignity, provenance, privacy, consent, correction, and control. They are not optional additions to a database; they determine whether an archive deserves to be trusted.</p>
      </div>
    </main>
  );
}
