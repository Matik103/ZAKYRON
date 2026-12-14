import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Contact ZAKYRON",
  description: "Contact ZAKYRON about research, institutional partnerships, human history, governance, and the work of preserving humanity&apos;s story.",
};

export default function ContactPage() {
  return (
    <DocumentPage
      kicker="Contact ZAKYRON"
      title="The work of preserving humanity is bigger than any one institution."
      lede="ZAKYRON welcomes thoughtful correspondence from researchers, archivists, public institutions, community organisations, technologists, and people who believe that every human life belongs in our shared history."
    >
      <p>Preserving human memory and improving our understanding of human life cannot be accomplished by technology alone. The work needs knowledge of communities, public health, civil registration, history, ethics, research, privacy, and long-term data stewardship.</p>

      <h2 className="pt-4 text-2xl text-navy">Start a conversation</h2>
      <p>Introduce yourself and explain the subject of your inquiry. This is an exploratory correspondence channel; submitting an inquiry does not create a formal partnership, research agreement, archive submission, or commitment to provide a service.</p>
      <ContactForm />
      <p className="mt-4 text-sm">Prefer email? Write to <a className="text-navy underline decoration-gold underline-offset-4" href="mailto:contact@zakyron.org">contact@zakyron.org</a>.</p>

      <h2 className="pt-10 text-2xl text-navy">The conversations we are especially interested in</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>Population, mortality, longevity, and the quality of health and civil-registration data.</li>
        <li>Community archives, oral history, cultural memory, and the preservation of ordinary lives.</li>
        <li>Public-health institutions, universities, libraries, museums, and responsible civil-society partnerships.</li>
        <li>Privacy engineering, data stewardship, digital preservation, and accountable governance.</li>
        <li>Ways to make reliable knowledge useful to communities and the people working to protect human life.</li>
      </ul>
      <h2 className="pt-4 text-2xl text-navy">Account and technical support</h2>
      <p>For help with account access or website functionality, contact <a className="text-navy underline decoration-gold underline-offset-4" href="mailto:support@zakyron.org">support@zakyron.org</a>. Do not send passwords or authentication codes.</p>
      <h2 className="pt-4 text-2xl text-navy">A note on privacy</h2>
      <p>This form is for professional and general correspondence only. Do not submit personal archive material, identity documents, health information, passwords, or another person&apos;s private history. ZAKYRON does not accept those materials through this channel. The form stores inquiries for review; it does not promise a response time or establish a confidential professional relationship.</p>
    </DocumentPage>
  );
}
