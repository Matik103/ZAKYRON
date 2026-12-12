import type { Metadata } from "next";
import { IllustrativeBanner } from "@/components/illustrative-banner";
import { Provenance } from "@/components/provenance";
import { causeSamples } from "@/lib/content";

export const metadata: Metadata = {
  title: "Mortality observatory",
  description: "Illustrative mortality layout. Not a medical classification and not an operating observatory.",
};

export default function MortalityPage() {
  return (
    <main>
      <IllustrativeBanner />
      <div className="mx-auto max-w-6xl px-6 py-14">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Mortality observatory</p>
        <h1 className="mt-3 max-w-3xl text-4xl text-navy md:text-5xl">Loss, shown with its limits.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed">
          A real observatory would cite a published cause classification and a published definition of preventable mortality. This page does neither. The shares below are a layout sample, not findings.
        </p>
        <div className="mt-10 grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 className="text-2xl text-navy">Sample cause groupings</h2>
            <table className="mt-4 w-full border-t border-line text-left">
              <caption className="sr-only">Illustrative cause groupings and shares. Not a published classification.</caption>
              <thead>
                <tr className="border-b border-line text-sm text-slate">
                  <th scope="col" className="py-3 font-medium">Grouping</th>
                  <th scope="col" className="py-3 text-right font-medium">Share</th>
                </tr>
              </thead>
              <tbody>
                {causeSamples.map((cause) => (
                  <tr key={cause.name} className="border-b border-line">
                    <th scope="row" className="py-3 font-normal text-ink">{cause.name}</th>
                    <td className="font-data py-3 text-right text-navy">{cause.share}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-sm text-slate">Shares are parts of this sample only. They are not percentages of real deaths.</p>
          </div>
          <aside className="border border-line p-5">
            <h2 className="text-xl text-navy">Preventable mortality</h2>
            <p className="mt-3 leading-relaxed">
              Withheld. Preventable, potentially avoidable, and not avoidable are scientific categories. This preview will not classify a death without a cited method.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-slate">
              Life expectancy and a Human Survival Index are also withheld. No method or weighting has been reviewed.
            </p>
          </aside>
        </div>
        <div className="mt-10">
          <Provenance />
        </div>
      </div>
    </main>
  );
}
