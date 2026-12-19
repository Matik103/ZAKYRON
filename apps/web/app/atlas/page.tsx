import type { Metadata } from "next";
import Link from "next/link";
import { LivingAtlasMap } from "@/components/living-atlas-map";

export const metadata: Metadata = {
  title: "Human Atlas",
  description: "The principles and evidence standards for a global view of population, human geography, and change.",
};

export default function AtlasPage() {
  return (
    <main>
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Human Atlas</p>
        <h1 className="mt-3 max-w-3xl text-4xl text-navy md:text-5xl">Humanity has a geography. Every generation leaves a trace.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed">People are born, move, settle, leave, and die in particular places. The Human Atlas is ZAKYRON&apos;s public lens on that shared geography: a way to understand population, change, and the uneven record of human life without turning people into points on a map.</p>
        
        <link rel="preload" href="/earth/zakyron-globe.jpg" as="image" />
        <section className="mt-12 bg-navy px-5 py-7 text-ivory sm:px-8 sm:py-10 md:px-10">
          <div className="mb-7 max-w-3xl">
            <p className="text-sm tracking-[0.14em] text-gold">A shared human home</p>
            <h2 className="mt-3 text-3xl">One planet. Many lives. A connected story.</h2>
            <p className="mt-4 leading-relaxed text-ivory/75">Explore the Earth as a geographic system. The Atlas distinguishes licensed population estimates from ZAKYRON archive events. Births and verified deaths appear only as privacy-protected aggregates after evidence review; individual lives are never exposed as public map points.</p>
          </div>
          <LivingAtlasMap />
        </section>
        <section className="mt-16 max-w-3xl">
          <h2 className="text-3xl text-navy">What the Atlas is intended to help us understand</h2>
          <p className="mt-4 leading-relaxed">Where people live, how populations grow and age, how movement reshapes communities, and where the historical record is strong or silent. These patterns help explain the conditions in which lives are lived and the inequalities that shape health, opportunity, and longevity.</p>
          <p className="mt-4 leading-relaxed">Place matters because suffering and opportunity are not evenly distributed. It also matters because a life is easier to erase when it is detached from the ground it stood on. The Atlas holds those two truths together.</p>
        </section>
        <section className="mt-14 grid gap-12 border-t border-line pt-12 md:grid-cols-2">
          <div><h2 className="text-2xl text-navy">Coverage is part of the story</h2><p className="mt-3 leading-relaxed">Births and deaths are not recorded with the same completeness in every country, decade, or community. Some systems are delayed. Some populations are undercounted. Some events are never formally documented. A missing mark is not proof that a person was never there. An honest atlas names the gap instead of smoothing it into a clean picture.</p></div>
          <div><h2 className="text-2xl text-navy">Public knowledge. Private lives.</h2><p className="mt-3 leading-relaxed">The Atlas is built around protected aggregate information. Names, family histories, precise homes, and identifiable health records do not belong in a public population view. Aggregation is a protection, not a decoration; it must account for small groups and the risk of identifying people by combining datasets. ZAKYRON archive events remain separate from external population estimates and are never presented as worldwide coverage.</p></div>
        </section>
        <section className="mt-14 max-w-3xl border-t border-line pt-12">
          <h2 className="text-2xl text-navy">A standard readers can examine</h2>
          <p className="mt-3 leading-relaxed">Every published view should state where the information came from, which years it covers, who is included, how a figure was counted or estimated, and what remains uncertain. Two places should be compared only when their definitions and record quality allow it.</p>
          <p className="mt-6"><Link href="/methodology" className="text-navy underline decoration-gold underline-offset-4">Read the evidence and methodology standards</Link>.</p>
        </section>
      </div>
    </main>
  );
}
