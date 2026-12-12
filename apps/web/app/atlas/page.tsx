import type { Metadata } from "next";
import { AtlasExplorer } from "@/components/atlas-explorer";
import { IllustrativeBanner } from "@/components/illustrative-banner";
import { regions } from "@/lib/content";

export const metadata: Metadata = {
  title: "Human Atlas",
  description: "Illustrative preview of aggregated population views. Not a live census and not a map of individual people.",
};

export default function AtlasPage() {
  return (
    <main>
      <IllustrativeBanner />
      <div className="mx-auto max-w-6xl px-6 py-14">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Human Atlas</p>
        <h1 className="mt-3 max-w-3xl text-4xl text-navy md:text-5xl">Population patterns, without naming a person.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed">
          A finished atlas would show reviewed aggregates: who is counted, for which period, by which method, and where the data stops. No such dataset is attached. The figures below are samples so the layout can be reviewed.
        </p>
        <div className="mt-10">
          <AtlasExplorer regions={regions} />
        </div>
        <aside className="mt-12 border border-line p-5">
          <h2 className="text-xl text-navy">What this preview withholds</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed">
            <li>Individual locations and identities.</li>
            <li>Cause of death. That view belongs in the observatory, and only with a cited method.</li>
            <li>Preventable mortality. No published definition is attached, so the product does not invent one.</li>
            <li>A historical timeline. No year series is loaded, so the control is not shown as if it worked.</li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
