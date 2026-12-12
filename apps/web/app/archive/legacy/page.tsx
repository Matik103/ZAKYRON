import type { Metadata } from "next";
import { ConsentPanel } from "@/components/consent-panel";

export const metadata: Metadata = { title: "Digital legacy" };

export default function LegacyPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Digital legacy</p>
      <h1 className="mt-3 text-4xl text-navy">Preserve what someone chose to leave—not a claim that they remain.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Digital legacy is an optional part of the proposed archive. A person may choose to preserve selected stories, photographs, documents, or recordings and decide who may access them later. It is separate from ordinary archive storage and from research consent.</p>
      <section className="mt-8 grid gap-6 md:grid-cols-2">
        <article className="border border-line p-5"><h2 className="text-2xl text-navy">Preserve</h2><p className="mt-2 leading-relaxed">Keep selected original material under clearly stated retention and access rules, subject to applicable law and the person&apos;s choices.</p></article>
        <article className="border border-line p-5"><h2 className="text-2xl text-navy">Remember</h2><p className="mt-2 leading-relaxed">Allow designated people to open specific memories later, only where the contributor gave clear permission.</p></article>
      </section>
      <section className="mt-8 border border-dashed border-line p-6">
        <p className="text-sm text-gold-deep">Not available</p>
        <h2 className="mt-2 text-2xl text-navy">No recordings, legacy files, or AI representations exist in this preview.</h2>
        <p className="mt-3 leading-relaxed">If a generated representation is ever considered, it must be separately and explicitly consented to, clearly labelled as generated, and governed by safeguards against deception and misuse. It is not the person&apos;s consciousness, identity, or survival after death.</p>
      </section>
      <div className="mt-10 max-w-2xl">
        <h2 className="text-2xl text-navy">Separate legacy permissions</h2>
        <p className="mt-2 text-sm leading-relaxed">The controls are illustrative only. They do not save consent or create a legacy instruction.</p>
        <div className="mt-4"><ConsentPanel /></div>
      </div>
    </main>
  );
}
