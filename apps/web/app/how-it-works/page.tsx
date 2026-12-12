import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "How it works",
  description: "How the proposed ZAKYRON archive, atlas, and research environment are intended to relate.",
};

export default function HowItWorksPage() {
  return (
    <DocumentPage
      kicker="How it works"
      title="Three connected responsibilities. Separate permissions and safeguards."
      lede="ZAKYRON is being designed around a personal archive, a public Human Atlas, and a research environment. They share a mission, but they should not share unrestricted access to the same personal information."
    >
      <h2 className="pt-4 text-2xl text-navy">1. A person controls their archive</h2>
      <p>A future participant could create a provisional human record and choose whether to preserve life events, stories, documents, photographs, or recordings. A government identity document would not automatically be required to begin. The record would state what is self-reported, reported by another source, institutionally verified, or historically documented.</p>
      <p>Personal archive content would be private by default. A person would be able to choose an audience for individual items, review permissions, request corrections, and understand the limits of retention and deletion before contributing.</p>
      <h2 className="pt-4 text-2xl text-navy">2. The Human Atlas presents protected aggregates</h2>
      <p>The Atlas is intended to bring together population and related indicators from credible public and institutional sources. It would not expose personal names, private stories, precise locations, or individual records. Every published view would explain its source, period, definitions, method, uncertainty, and coverage limitations.</p>
      <h2 className="pt-4 text-2xl text-navy">3. Research access is separately governed</h2>
      <p>Researchers would apply for a defined purpose and receive only the minimum approved information needed for that work. Access would be time-limited, logged, reviewed, and separated from personal media and private archive content. Research participation would not be inferred from ordinary archive participation.</p>
      <h2 className="pt-4 text-2xl text-navy">4. Birth, life, and death information need evidence</h2>
      <p>Events may be reported by the person, a family member, an institution, or a historical source. Each source and its reliability should be described. A death report must not automatically change a person&apos;s status to deceased; an authorised review and appropriate evidence would be required. ZAKYRON would not issue legal certificates or replace civil authorities.</p>
      <h2 className="pt-4 text-2xl text-navy">5. Digital legacy is optional</h2>
      <p>A person could make separate choices about preserving selected original material and allowing designated people to access it later. Any future AI-generated representation would be an entirely separate decision, clearly labelled as generated, and never described as the person&apos;s consciousness or survival.</p>
      <h2 className="pt-4 text-2xl text-navy">What is available today</h2>
      <p>This website is an information and design preview. It does not create personal accounts, store memories, verify life events, provide researcher access, or connect live population and mortality datasets. No sensitive information should be entered into its demonstration forms.</p>
    </DocumentPage>
  );
}
