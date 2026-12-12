import type { Metadata } from "next";

export const metadata: Metadata = { title: "Life timeline" };

export default function TimelinePage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Life timeline</p>
      <h1 className="mt-3 text-4xl text-navy">A life is more than a list of dates.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">The timeline is intended to let a person preserve meaningful events in their own words. Dates may be exact, approximate, remembered, reported, or unknown. The interface must never turn uncertainty into false precision.</p>
      <section className="mt-10 border border-dashed border-line p-7">
        <p className="text-sm text-gold-deep">No events recorded</p>
        <h2 className="mt-2 text-2xl text-navy">Your timeline is empty because no record exists.</h2>
        <p className="mt-3 max-w-xl leading-relaxed">When the archive is operational, a person could add a birth or arrival, a move, a relationship, a learning experience, a contribution, or any other event they choose to preserve. Each item would have its own source, date confidence, and audience setting.</p>
      </section>
      <section className="mt-10">
        <h2 className="text-2xl text-navy">How an event should be described</h2>
        <ul className="mt-4 space-y-2 leading-relaxed"><li><strong>What happened:</strong> the person&apos;s account, without forcing a predefined narrative.</li><li><strong>When:</strong> exact, approximate, a range, or unknown.</li><li><strong>Evidence:</strong> self-reported, reported by another source, or independently documented.</li><li><strong>Audience:</strong> private by default, with item-level sharing if chosen.</li></ul>
      </section>
    </main>
  );
}
