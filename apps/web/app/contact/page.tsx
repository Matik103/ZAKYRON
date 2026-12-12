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
      lede="We welcome thoughtful conversations with researchers, archivists, public institutions, community organisations, technologists, and people who believe that every human life belongs in our shared history."
    >
      <p>Humanity&apos;s story cannot be preserved by technology alone. It requires people who understand communities, public health, civil registration, history, ethics, data, and the responsibility that comes with holding another person&apos;s story. ZAKYRON is building relationships across those fields so that the work is shaped by knowledge and experience from the beginning.</p>

      <h2 className="pt-4 text-2xl text-navy">Start a conversation</h2>
      <p>Use the form to introduce yourself and tell us what brings you here. Whether you are exploring a research collaboration, an institutional partnership, contributing archival knowledge, or asking about the mission, your message will help us understand where a meaningful conversation can begin.</p>
      <ContactForm />

      <h2 className="pt-10 text-2xl text-navy">The conversations we are especially interested in</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>Population, mortality, longevity, and the quality of health and civil-registration data.</li>
        <li>Community archives, oral history, cultural memory, and the preservation of ordinary lives.</li>
        <li>Public-health institutions, universities, libraries, museums, and responsible civil-society partnerships.</li>
        <li>Privacy engineering, data stewardship, digital preservation, and accountable governance.</li>
        <li>Ways to make reliable knowledge useful to communities and the people working to protect human life.</li>
      </ul>
      <h2 className="pt-4 text-2xl text-navy">A note on privacy</h2>
      <p>This contact channel is for professional and general correspondence. Please do not submit personal archive material, identity documents, health information, or another person&apos;s private history. Those materials require a separate, purpose-built and protected process.</p>
    </DocumentPage>
  );
}
