import type { Metadata } from "next";
import Link from "next/link";
import { EarthGlobe } from "@/components/earth-globe";

export const metadata: Metadata = {
  title: "Human Atlas",
  description: "An editorial introduction to the Human Atlas: a public way of seeing humanity in place and time.",
};

export default function AtlasPage() {
  return (
    <main>
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Human Atlas</p>
        <h1 className="mt-3 max-w-3xl text-4xl text-navy md:text-5xl">Humanity has a geography. It also has a memory of that geography.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed">People are born, move, settle, leave, and die in particular places. The Human Atlas is the public face of that fact. It is meant to help a reader see population and change across the world without turning a person into a point on a map.</p>

        <section className="mt-12 grid items-center gap-8 overflow-hidden bg-navy px-6 py-10 text-ivory md:grid-cols-[1fr_0.9fr] md:px-10">
          <div>
            <p className="text-sm tracking-[0.14em] text-gold">A shared human home</p>
            <h2 className="mt-3 text-3xl">One planet. Many lives. A connected story.</h2>
            <p className="mt-4 max-w-lg leading-relaxed text-ivory/75">The globe is a portrait of a shared world, not a register of people and not a live feed of events. When the Atlas can speak with evidence, it will do so in language a reader can examine.</p>
          </div>
          <EarthGlobe compact />
        </section>

        <section className="mt-16 max-w-3xl">
          <h2 className="text-3xl text-navy">What the Atlas is for</h2>
          <p className="mt-4 leading-relaxed">A serious atlas of humanity would show where people live, how populations grow and age, how movement reshapes communities, and where the historical record is strong or silent. It would be useful to someone trying to understand a century, a region, or a pattern of loss. It would not be a surveillance map, a leaderboard of nations, or a substitute for the civil records of any state.</p>
          <p className="mt-4 leading-relaxed">Place matters because suffering, longevity, and opportunity are not evenly distributed. It also matters because a life is easier to erase when it is detached from the ground it stood on. The Atlas exists to hold those two truths together.</p>
        </section>

        <section className="mt-14 grid gap-12 border-t border-line pt-12 md:grid-cols-2">
          <div>
            <h2 className="text-2xl text-navy">Coverage is part of the story</h2>
            <p className="mt-3 leading-relaxed">Births and deaths are not recorded with the same care in every country, decade, or community. Some systems are late. Some populations are undercounted. Some events are never written down. A missing mark is not proof that a person was never there. An honest atlas names the gap instead of smoothing it into a clean picture.</p>
          </div>
          <div>
            <h2 className="text-2xl text-navy">Public knowledge, private lives</h2>
            <p className="mt-3 leading-relaxed">What belongs in public is a pattern large enough to be understood without identifying the people inside it. Names, family histories, precise homes, and health records stay out of the Atlas. Aggregation is a protection, not a decoration, and it fails when a place or a group is small enough to be recognised.</p>
          </div>
        </section>

        <section className="mt-14 max-w-3xl border-t border-line pt-12">
          <h2 className="text-2xl text-navy">How a future reading should work</h2>
          <p className="mt-3 leading-relaxed">A published view should say where the information came from, which years it covers, who is included, how a figure was counted or estimated, and what remains uncertain. Two places should be compared only when their definitions and the quality of their records allow it. Until that standard can be met, the Atlas will not invent a map in order to look finished.</p>
          <p className="mt-6">
            <Link href="/methodology" className="text-navy underline decoration-gold underline-offset-4">The standards for evidence</Link>
            <span> sit beside this ambition. They are the difference between a picture of humanity and a picture of our confidence.</span>
          </p>
        </section>
      </div>
    </main>
  );
}
