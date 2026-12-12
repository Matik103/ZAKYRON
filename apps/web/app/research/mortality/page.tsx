import type { Metadata } from "next";
import { IllustrativeBanner } from "@/components/illustrative-banner";
import { Provenance } from "@/components/provenance";

export const metadata: Metadata = {
  title: "Mortality observatory",
  description: "The planned mortality research environment. No mortality dataset or analytical method is connected yet.",
};

export default function MortalityPage() {
  return (
    <main>
      <IllustrativeBanner />
      <div className="mx-auto max-w-6xl px-6 py-14">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Mortality observatory</p>
        <h1 className="mt-3 max-w-3xl text-4xl text-navy md:text-5xl">Understand why lives are lost. Find where more can be protected.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed">
          The Mortality Observatory is intended to examine patterns in deaths, causes, inequalities, and longevity. It must do so with transparent definitions, careful interpretation, and respect for the people behind every record.
        </p>
        <section className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="border border-line p-7">
            <p className="text-sm text-gold-deep">Data status</p>
            <h2 className="mt-2 text-2xl text-navy">No mortality dataset is connected.</h2>
            <p className="mt-3 leading-relaxed">There are no figures, rankings, charts, or cause-of-death comparisons to report at this stage. We will not manufacture sample shares or present illustrative values as evidence.</p>
            <div className="mt-7"><Provenance /></div>
          </div>
          <div>
            <h2 className="text-2xl text-navy">Questions the observatory is being designed to examine</h2>
            <ul className="mt-4 space-y-3 leading-relaxed">
              <li>How do mortality patterns differ by age, place, period, and documented cause?</li>
              <li>Where are the largest gaps in registration and cause-of-death information?</li>
              <li>How should uncertainty and changes in classification be represented?</li>
              <li>Which deaths may be considered preventable under a clearly cited and appropriate method?</li>
              <li>How can evidence inform prevention without overstating what the data can establish?</li>
            </ul>
          </div>
        </section>
        <section className="mt-12 border-t border-line pt-8">
          <h2 className="text-2xl text-navy">No single number tells the whole story</h2>
          <p className="mt-3 max-w-3xl leading-relaxed">Life expectancy, healthy life expectancy, cause-specific mortality, and preventable mortality measure different things. Any future publication must state its population, period, denominator, classification, estimation method, uncertainty, and limitations. Preventability must never be inferred from a cause label alone.</p>
        </section>
      </div>
    </main>
  );
}
