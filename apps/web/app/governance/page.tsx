import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = { title: "Governance" };

export default function GovernancePage() {
  return (
    <DocumentPage
      kicker="Governance"
      title="No generation should own the memory alone."
      lede="Proposed direction only. There is no legal entity, board, trust, or independent oversight body yet."
    >
      <p>
        A human archive becomes dangerous if one founder, company, or government can read every private history. The long-term design separates mission stewardship, operations, scientific method, and privacy oversight.
      </p>
      <p>
        Before any real personal record is kept, the open questions include jurisdiction, who would be accountable, how a child gains control of a record, how a death is verified, and how the archive continues if a vendor fails.
      </p>
      <p>
        Partnerships are not claimed. A conversation with an institution is not an agreement.
      </p>
    </DocumentPage>
  );
}
