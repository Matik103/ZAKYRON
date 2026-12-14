import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "How ZAKYRON works",
  description: "How the Human Archive, Human Atlas, and research responsibilities fit together.",
};

export default function HowItWorksPage() {
  return (
    <DocumentPage
      kicker="How it works"
      title="One mission. Three connected responsibilities. Clear boundaries between them."
      lede="ZAKYRON brings together a personal human archive, a public Human Atlas, and a research environment. They share a purpose, but they do not share unrestricted access to personal information."
    >
      <aside className="border-l-2 border-gold bg-[#eee8dc] px-5 py-4"><p className="font-medium text-navy">What is available today</p><p className="mt-2 text-sm leading-relaxed">The public website explains the intended model and its safeguards. The private archive is being introduced in stages. Uploads, family invitations, health-data collection, public personal profiles, researcher access to individual records, and digital-legacy generation are not available. A described future capability should not be understood as an active service.</p></aside>\n      <h2 className="pt-4 text-2xl text-navy">The Human Archive: a person&apos;s story, held with care</h2>
      <p>The Human Archive is centred on the person. It is designed to hold a life record, a timeline, stories, documents, photographs, and recordings in a way that respects the individual&apos;s choices. A person should be able to begin a provisional record without a government identity document. Evidence and uncertainty are recorded honestly; a missing document is never treated as proof that a life did not exist.</p>
      <p>Personal material is private by default. Each item has its own audience and permissions. A family relationship does not automatically grant access to another person&apos;s history.</p>
      <h2 className="pt-4 text-2xl text-navy">The Human Atlas: a view of humanity, not a map of individuals</h2>
      <p>The Atlas brings together population and related indicators from credible public and institutional sources. It is designed to show patterns across places and time while protecting the people represented. It does not expose names, private stories, precise homes, or individual records. Every published view must explain its source, period, definitions, method, uncertainty, and coverage.</p>
      <h2 className="pt-4 text-2xl text-navy">ZAKYRON Intelligence: research with boundaries</h2>
      <p>Research is governed by a defined purpose and a reviewed scope. Access should be limited to the minimum information required, time-bound, logged, and subject to safeguards against re-identification. A researcher&apos;s institutional affiliation is not permission to inspect private archives.</p>
      <h2 className="pt-4 text-2xl text-navy">Birth, life, and death require evidence</h2>
      <p>Information may be reported by an individual, a family member, an institution, or a historical source. The source and evidence class must remain visible. A death report does not automatically change a person&apos;s status to deceased. Review and appropriate evidence are required. ZAKYRON does not issue legal certificates or replace civil authorities.</p>
      <h2 className="pt-4 text-2xl text-navy">Digital legacy is a separate choice</h2>
      <p>Preserving original material, allowing designated people to access it later, and creating an AI-generated representation are three different decisions. None is implied by ordinary archive participation. Any generated representation must be labelled as generated and must never be described as a person&apos;s consciousness or survival.</p>
      <p>Across every part of the system, the governing idea is the same: a person&apos;s life is not a resource to be taken. It is a history entrusted under clear conditions.</p>
    </DocumentPage>
  );
}
