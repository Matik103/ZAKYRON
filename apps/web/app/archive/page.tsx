import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Human Archive",
  description: "The ZAKYRON Human Archive: a private record of a life, kept in a person’s own words and governed by their choices.",
};

export default function ArchiveOverviewPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human Archive</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy md:text-5xl">A life should be able to outlast the people who remember it.</h1>
      <div className="mt-6 max-w-2xl space-y-4 leading-relaxed">
        <p>Most of what a person was does not enter an official file. The work of a day, the voice of a parent, the reason a family moved, the name of a place that no longer exists: these are the materials of a human archive. ZAKYRON gives this overlooked history a place in its institutional mission: to preserve it with context and respect for the person whose life it represents.</p>
        <p>The archive is private. It is not a profile, a feed, or a public memorial created by someone else. A record begins with a person’s own account. Evidence can be added, questioned, corrected, or left uncertain. A missing document would not be treated as a missing life, and a government paper would not be required before a person was allowed to speak.</p>
        <p>Around that centre sit the parts of a life that need their own care. A <em>human record</em> describes who is known and how that knowledge is held. A <em>timeline</em> keeps events without forcing every date to look exact. A <em>personal archive</em> holds words, images, and recordings apart from any public study. <em>Family</em> is context, not a right to open someone else&apos;s life. <em>Consent</em> is a set of separate choices. <em>Legacy</em> is what a person deliberately leaves, and nothing more.</p>
        <p>The pages beside this one explain the principles that govern the archive: dignity, provenance, privacy, and control.</p>
      </div>
    </main>
  );
}
