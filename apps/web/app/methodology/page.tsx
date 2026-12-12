import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Methodology",
  description: "The evidence, provenance, uncertainty, and quality standards ZAKYRON intends to apply.",
};

export default function MethodologyPage() {
  return (
    <DocumentPage
      kicker="Methodology and evidence"
      title="Show the evidence. Explain the uncertainty. Never hide the gaps."
      lede="A methodology is not decoration around a result. It is how a reader understands what a number means, where it came from, and what it cannot tell them. The standards below are proposed requirements for future ZAKYRON research."
    >
      <h2 className="pt-4 text-2xl text-navy">Every published measure needs provenance</h2>
      <p>Any future indicator should identify its source institution, dataset or publication, version where available, date retrieved, reporting period, geographic coverage, population definition, denominator, and any transformations applied. Where a result is derived from multiple sources, the contribution of each source should be described.</p>
      <h2 className="pt-4 text-2xl text-navy">Distinguish observation from estimation</h2>
      <p>Observed registrations, survey responses, administrative records, modelled estimates, and projections are not interchangeable. A chart must label which kind of information it displays. An estimate should not be presented as a direct count, and a projection should not be described as a known future outcome.</p>
      <h2 className="pt-4 text-2xl text-navy">Make uncertainty visible</h2>
      <p>Where source data or methods provide uncertainty intervals, those should be shown and explained. Where uncertainty cannot be quantified, limitations should still be described. Small populations, incomplete registration, changing borders, conflict, migration, and inconsistent cause-of-death coding can all affect interpretation.</p>
      <h2 className="pt-4 text-2xl text-navy">Respect differences in data coverage</h2>
      <p>Registration coverage varies by country, region, age, sex, time period, and population group. Missing or delayed records do not establish that a person or event did not exist. ZAKYRON should document known gaps and avoid ranking countries or communities without accounting for differences in source quality and coverage.</p>
      <h2 className="pt-4 text-2xl text-navy">Mortality classifications require care</h2>
      <p>Cause-of-death analysis must identify the classification system and version used, explain how underlying and contributing causes are handled, and disclose comparability limitations. Preventable or avoidable mortality requires a cited definition and appropriate population context. A cause label alone is not enough to determine whether an individual death was preventable.</p>
      <h2 className="pt-4 text-2xl text-navy">Protect people in small groups</h2>
      <p>Aggregated information can still reveal identities when geographic areas or population groups are small or when tables are combined. Future public outputs should use disclosure review, suitable aggregation thresholds, suppression where needed, and controls against differencing attacks. Exact personal locations and identifiable records do not belong in the public atlas.</p>
      <h2 className="pt-4 text-2xl text-navy">Corrections and reproducibility</h2>
      <p>Material errors should be corrected transparently, with a record of what changed and why. Methods and code should be documented sufficiently for independent scrutiny where licensing, privacy, and security allow. Independent review should be sought for high-impact measures and novel methods.</p>
      <h2 className="pt-4 text-2xl text-navy">Current publication status</h2>
      <p>No population or mortality dataset is connected to this preview, and no ZAKYRON research findings are being published here. These principles describe the intended standard, not a completed methodology approval or a claim of scientific validation.</p>
    </DocumentPage>
  );
}
