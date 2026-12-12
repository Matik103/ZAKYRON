import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Human Archive",
  description: "The idea of a private human archive: a life kept in a person's own words, with permissions that remain theirs.",
};

export default function ArchiveOverviewPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human Archive</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy md:text-5xl">A life should be able to outlast the people who remember it.</h1>
      <div className="mt-6 max-w-2xl space-y-4 leading-relaxed">
        <p>Most of what a person was does not enter an official file. The work of a day, the voice of a parent, the reason a family moved, the name of a place that no longer exists: these are the materials of a human archive. ZAKYRON is being designed so that a person can keep them, and decide what happens to them.</p>
        <p>The archive is private. It is not a profile, a feed, or a public memorial created by someone else. A record would begin as the person&apos;s own account. Evidence could later be added, disputed, or left uncertain. A missing document would not be treated as a missing life, and a government paper would not be required before a person was allowed to speak.</p>
        <p>Around that centre sit the parts of a life that need their own care. A <em>human record</em> describes who is known and how that knowledge is held. A <em>timeline</em> keeps events without forcing every date to look exact. A <em>personal archive</em> holds words, images, and recordings apart from any public study. <em>Family</em> is context, not a right to open someone else&apos;s life. <em>Consent</em> is a set of separate choices. <em>Legacy</em> is what a person deliberately leaves, and nothing more.</p>
        <p>The pages beside this one explain those ideas. They are not an account, and they do not ask you to place a life into them.</p>
      </div>
    </main>
  );
}
