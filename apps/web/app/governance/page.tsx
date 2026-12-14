import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Governance and stewardship",
  description: "The principles that guide ZAKYRON&apos;s accountability, scientific independence, and intergenerational stewardship.",
};

export default function GovernancePage() {
  return (
    <DocumentPage
      kicker="Governance and stewardship"
      title="No generation should own the memory of humanity."
      lede="An initiative that hopes to be entrusted with human history must design accountability before it seeks scale. Its promises should be judged by structures and controls people can inspect—not by institutional language alone."
    >
      <aside className="border-l-2 border-gold bg-[#eee8dc] px-5 py-4"><p className="font-medium text-navy">Status of this framework</p><p className="mt-2 text-sm leading-relaxed">This page describes proposed governance principles and functions for ZAKYRON&apos;s development. It does not represent that a legal entity, board, trustees, independent ethics committee, or formal oversight body has already been established. Legal structure and governance arrangements require qualified advice, consultation, and formal adoption.</p></aside>
      <p>A human archive can become harmful if one founder, company, government, or institution has unchecked power over private histories. ZAKYRON&apos;s governance model is built around distributed responsibility, decisions that can be reviewed, and a mission that must outlast its original builders.</p>
      <h2 className="pt-4 text-2xl text-navy">A temporary custodian</h2>
      <p>No generation owns the memory of humanity. Each generation is a temporary custodian, responsible for preserving it and making it more useful to those who follow. This principle guides access, stewardship, funding, technology choices, and succession.</p>
      <h2 className="pt-4 text-2xl text-navy">Responsibilities must remain distinct</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li><strong>Mission stewardship:</strong> protect the founding purpose and long-term public benefit.</li>
        <li><strong>Operations:</strong> maintain services, security, continuity, and responsible financial management.</li>
        <li><strong>Scientific independence:</strong> protect research methods, publication standards, corrections, and disclosure of conflicts of interest.</li>
        <li><strong>Privacy and rights oversight:</strong> review data practices, complaints, consent, access, and potential harms independently.</li>
        <li><strong>Community participation:</strong> ensure affected people and underrepresented communities can shape the policies that concern them.</li>
      </ul>
      <h2 className="pt-4 text-2xl text-navy">Accountability before access</h2>
      <p>Before sensitive personal records are accepted at scale, the institution must establish its accountable legal operator, jurisdiction-specific legal basis, age-appropriate participation rules, evidence and verification standards, cross-border transfer controls, retention and deletion rules, breach response, independent appeals, and a clear process for complaints.</p>
      <p>Independent trustees or directors, scientific advisers, privacy and ethics oversight, and community representation must not be decorative titles. If established, these structures need defined authority, published responsibilities, conflict-of-interest rules, and a way to hold decisions to account.</p>
      <h2 className="pt-4 text-2xl text-navy">Scientific and public accountability</h2>
      <p>Research publications must disclose sources, methods, uncertainty, limitations, funding, and conflicts of interest. Material corrections must be visible. Research access must be purpose-limited and reviewed. Individual archive content remains outside research access unless a separate lawful basis and appropriate permission have been established.</p>
      <h2 className="pt-4 text-2xl text-navy">Continuity across generations</h2>
      <p>Long-term preservation requires documented succession, multiple independent copies, tested restoration, portable formats, cryptographic key governance, vendor exit plans, and periodic review. A promise to preserve information is not credible without a plan to recover it when systems or organisations fail.</p>
      <h2 className="pt-4 text-2xl text-navy">The standard we hold ourselves to</h2>
      <p>Governance is measured by the controls people can use and the decisions they can challenge—not by the language an institution uses to describe itself. ZAKYRON&apos;s commitment is to make its responsibilities, limitations, and accountability visible as the institution grows.</p>
    </DocumentPage>
  );
}
