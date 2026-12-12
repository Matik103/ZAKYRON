import type { Metadata } from "next";
import Link from "next/link";
import { AtlasExplorer } from "@/components/atlas-explorer";
import { IllustrativeBanner } from "@/components/illustrative-banner";

export const metadata: Metadata = {
  title: "Human Atlas",
  description: "The planned public atlas for carefully sourced, aggregated information about humanity. No live dataset is connected yet.",
};

export default function AtlasPage() {
  return (
    <main>
      <IllustrativeBanner />
      <div className="mx-auto max-w-6xl px-6 py-14">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Human Atlas</p>
        <h1 className="mt-3 max-w-3xl text-4xl text-navy md:text-5xl">Understand humanity without exposing individual lives.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed">The Human Atlas is intended to bring together responsible, source-grounded views of population, place, and change over time. Its purpose is not to count people for display. It is to make the limits of what is known visible alongside the information itself.</p>
        <div className="mt-10"><AtlasExplorer /></div>
        <section className="mt-12 grid gap-8 border-t border-line pt-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl text-navy">A record of coverage, not a claim of completeness</h2>
            <p className="mt-3 leading-relaxed">Civil registration and statistical systems differ across countries and periods. Some records arrive late, some populations are undercounted, and some events are never registered. The Atlas will identify those gaps rather than treating missing information as evidence that a person or event did not exist.</p>
          </div>
          <div>
            <h2 className="text-2xl text-navy">Public by design, private by default</h2>
            <p className="mt-3 leading-relaxed">Public views are planned for sufficiently aggregated information. Names, precise personal locations, private family histories, and individual health records do not belong on a public map.</p>
          </div>
        </section>
        <section className="mt-12 border-t border-line pt-8">
          <h2 className="text-2xl text-navy">How to read a future Atlas indicator</h2>
          <p className="mt-3 max-w-3xl leading-relaxed">Every published measure should identify its source, reporting period, geographic scope, population definition, denominator, method, uncertainty, and known coverage limitations. Comparisons should only be made when the underlying definitions and data quality support them.</p>
          <p className="mt-4"><Link href="/methodology" className="text-navy underline decoration-gold underline-offset-4">Read the proposed methodology and evidence standards</Link>.</p>
        </section>
      </div>
    </main>
  );
}
