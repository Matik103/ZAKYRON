import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Governance",
  description: "Proposed stewardship, accountability, scientific independence, and succession principles for ZAKYRON.",
};

export default function GovernancePage() {
  return (
    <DocumentPage
      kicker="Governance and stewardship"
      title="No generation should own the memory of humanity."
      lede="These are proposed principles, not a description of an established legal entity or governing board. ZAKYRON has not yet appointed independent trustees, directors, or oversight bodies."
    >
      <p>A human archive can become harmful if one founder, company, government, or institution has unchecked power over private histories. The long-term structure must distribute authority, make decisions reviewable, and ensure that the mission can outlast its original builders.</p>
      <h2 className="pt-4 text-2xl text-navy">A temporary custodian</h2>
      <p>No generation owns the memory of humanity. Each generation is a temporary custodian, responsible for preserving it and making it more useful to those who follow. This principle should guide access, stewardship, funding, technology choices, and succession.</p>
      <h2 className="pt-4 text-2xl text-navy">Separate responsibilities</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li><strong>Mission stewardship:</strong> protect the founding purpose and long-term public benefit.</li>
        <li><strong>Operations:</strong> maintain services, security, continuity, and responsible financial management.</li>
        <li><strong>Scientific independence:</strong> govern research methods, publication standards, corrections, and conflicts of interest.</li>
        <li><strong>Privacy and rights oversight:</strong> review data practices, complaints, consent, access, and potential harms independently.</li>
        <li><strong>Community participation:</strong> ensure that affected people and underrepresented communities can shape policies that concern them.</li>
      </ul>
      <h2 className="pt-4 text-2xl text-navy">Decisions that must be settled before real records are accepted</h2>
      <p>The legal jurisdiction and accountable operator; the legal basis for each category of processing; age-appropriate participation and guardianship; identity and death verification standards; cross-border data transfers; retention and deletion rules; breach response; independent appeals; and what happens if the organisation, a vendor, or a funding source fails.</p>
      <h2 className="pt-4 text-2xl text-navy">Scientific and public accountability</h2>
      <p>Future research publications should disclose sources, methods, uncertainty, limitations, funding, and conflicts of interest. Material corrections should be visible. Research access should be purpose-limited and reviewed, and individual archive content should remain outside research access unless a separate lawful basis and appropriate permission exist.</p>
      <h2 className="pt-4 text-2xl text-navy">Continuity across generations</h2>
      <p>Long-term preservation requires documented succession, multiple independent copies, tested restoration, portable formats, cryptographic key governance, vendor exit plans, and periodic review. A promise to preserve information is not credible without a plan to recover it when systems or organisations fail.</p>
      <h2 className="pt-4 text-2xl text-navy">What has not been constituted</h2>
      <p>There is not yet a board, a trust, an independent ethics body, or a partnership that could carry this duty. Those structures have to be created and made accountable before sensitive records are accepted or research access is offered. Until then, the principle stands without the office that must eventually enforce it.</p>
    </DocumentPage>
  );
}
