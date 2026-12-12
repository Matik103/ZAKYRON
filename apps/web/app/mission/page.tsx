import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = { title: "Mission" };

export default function MissionPage() {
  return (
    <DocumentPage
      kicker="Mission"
      title="Remember, understand, and help protect human life."
      lede="This is proposed language for a future institution. It is not a charter that a board has adopted, because no board exists."
    >
      <p>
        ZAKYRON would preserve histories that conventional archives miss, study how people live and die with methods that show their limits, and make reliable evidence usable by people trying to reduce preventable suffering.
      </p>
      <p>
        A person can be represented without becoming publicly identifiable. A verified death would change a public pattern and keep a private archive, according to consent and law. It would not delete the fact that the person lived.
      </p>
      <p>
        Missing data is not proof that a person never existed. ZAKYRON would not replace civil registration, and it would not decide legal identity.
      </p>
      <h2 className="pt-4 text-2xl text-navy">What the first public experience is for</h2>
      <p>
        To explain the institution before asking anyone to keep a record. The atlas, the archive, and the observatory in this website are previews of that explanation. They do not yet perform the work.
      </p>
    </DocumentPage>
  );
}
