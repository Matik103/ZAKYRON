import { Provenance } from "@/components/provenance";

export function AtlasExplorer() {
  return (
    <section aria-labelledby="atlas-data-heading" className="grid gap-8 lg:grid-cols-[1fr_1fr]">
      <div className="flex min-h-64 flex-col justify-between bg-navy p-7 text-ivory">
        <p className="text-sm tracking-[0.14em] text-gold">The atlas is being prepared</p>
        <div>
          <h2 id="atlas-data-heading" className="text-3xl">A map should tell the truth about what is known.</h2>
          <p className="mt-3 max-w-md leading-relaxed text-ivory/80">
            No geographic dataset is connected yet. We will not fill this space with invented population dots, borders, totals, or trends.
          </p>
        </div>
        <p className="text-xs text-ivory/65">No people or locations are plotted.</p>
      </div>
      <div className="flex flex-col justify-center border border-line p-7">
        <h2 className="text-2xl text-navy">What a published atlas view will include</h2>
        <ul className="mt-4 space-y-3 text-sm leading-relaxed">
          <li>Geography and reporting period, stated clearly.</li>
          <li>Source institution, dataset version, and retrieval date.</li>
          <li>Definitions, estimation method, and uncertainty.</li>
          <li>Coverage gaps, revisions, and known limitations.</li>
          <li>Aggregated results only, with safeguards against identifying individuals.</li>
        </ul>
        <div className="mt-6"><Provenance /></div>
      </div>
    </section>
  );
}
