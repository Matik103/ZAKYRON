import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Methodology",
  description: "The evidence, provenance, uncertainty, and quality standards that guide ZAKYRON research.",
};

export default function MethodologyPage() {
  return (
    <DocumentPage
      kicker="Methodology and evidence"
      title="Show the evidence. Explain the uncertainty. Never hide the gaps."
      lede="A number is only as useful as the evidence and method behind it. ZAKYRON's research standard is built around provenance, comparability, uncertainty, and the right of readers to question a finding."
    >
      <aside className="border-l-2 border-gold bg-[#eee8dc] px-5 py-4"><p className="font-medium text-navy">Current status</p><p className="mt-2 text-sm leading-relaxed">This page defines the standard that future ZAKYRON research publications must meet. It is not evidence that a completed dataset, validated indicator catalogue, or independent scientific review programme is already operating. No result should be published until its source, method, rights to use the data, and limitations have been checked.</p></aside>\n      <h2 className="pt-4 text-2xl text-navy">Every measure needs provenance</h2>
      <p>Published indicators must identify the source institution, dataset or publication, version where available, retrieval date, reporting period, geographic coverage, population definition, denominator, and transformations applied. When multiple sources contribute to a result, their roles must be described.</p>
      <h2 className="pt-4 text-2xl text-navy">Observation is not estimation</h2>
      <p>Registered events, survey responses, administrative records, modelled estimates, and projections are not interchangeable. Every chart and statement must identify which kind of information it presents. An estimate must not be presented as a direct count, and a projection must not be described as a known future outcome.</p>
      <h2 className="pt-4 text-2xl text-navy">Make uncertainty visible</h2>
      <p>Where a source or method provides uncertainty intervals, show and explain them. Where uncertainty cannot be quantified, describe the limitations. Small populations, incomplete registration, changing borders, conflict, migration, and inconsistent cause-of-death coding all affect interpretation.</p>
      <h2 className="pt-4 text-2xl text-navy">Respect differences in coverage</h2>
      <p>Registration coverage varies by country, region, age, sex, time period, and population group. Missing or delayed records do not establish that a person or event did not exist. Comparisons must not rank countries or communities without accounting for differences in source quality, definitions, and coverage.</p>
      <h2 className="pt-4 text-2xl text-navy">Mortality classifications require care</h2>
      <p>Cause-of-death analysis must identify the classification system and version used, explain how underlying and contributing causes are handled, and disclose comparability limits. Preventable or avoidable mortality requires a cited definition and appropriate population context. A cause label alone cannot establish that an individual death was preventable.</p>
      <h2 className="pt-4 text-2xl text-navy">Protect people represented in small groups</h2>
      <p>Aggregated information can still reveal identities when locations or groups are small, or when tables are combined. Public outputs require disclosure review, suitable aggregation thresholds, suppression where needed, and controls against differencing attacks. Exact personal locations and identifiable records do not belong in the public Atlas.</p>
      <h2 className="pt-4 text-2xl text-navy">Corrections and reproducibility</h2>
      <p>Material errors must be corrected transparently, with a record of what changed and why. Methods and code should be documented sufficiently for independent scrutiny where licensing, privacy, and security allow. High-impact measures and novel methods deserve independent review.</p>
      <h2 className="pt-4 text-2xl text-navy">Evidence before publication</h2>
      <p>These standards are a condition of publication, not a substitute for scientific review. ZAKYRON will not present population or mortality findings without a source and method that readers can examine alongside the result.</p>
    </DocumentPage>
  );
}
