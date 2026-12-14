import type { Metadata } from "next";
import Link from "next/link";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The account terms for using the ZAKYRON website.",
};

export default function TermsPage() {
  return (
    <DocumentPage
      kicker="Terms of Use"
      title="An account is a sign-in. It is not a public record."
      lede="This is an interim plain-language summary for the public website and account-registration flow, version 2026-12-12. It is not a comprehensive legal agreement and requires review by qualified counsel before being relied on as final terms. It does not grant research use, family access, or publication."
    >
      <h2 className="pt-4 text-2xl text-navy">What an account does</h2>
      <p>Creating an account lets a person sign in after verifying their email. It does not create a human record, a timeline, or a public profile. A display name is optional and is not a legal name.</p>
      <h2 className="pt-4 text-2xl text-navy">What acceptance does not do</h2>
      <p>Accepting these terms and the <Link href="/privacy" className="text-navy underline decoration-gold underline-offset-4">Privacy Policy</Link> does not publish personal information, open a record to other people, invite family, or enroll anyone in research. Each of those remains a separate choice, off until it is made.</p>
      <h2 className="pt-4 text-2xl text-navy">Your responsibility</h2>
      <p>Do not submit another person&apos;s private history, health information, or identity documents through account registration or the contact form. Keep the password to yourself. The sign-in service stores the credential. ZAKYRON does not copy it into an archive table.</p>
      <h2 className="pt-4 text-2xl text-navy">Use the service responsibly</h2>
      <p>Use only an account you are authorised to control. Do not attempt to access another person&apos;s account or records, interfere with the website, bypass access controls, submit malicious code, or use the service to violate another person&apos;s rights. Do not submit material you do not have permission to provide.</p>
      <h2 className="pt-4 text-2xl text-navy">What the service does not provide</h2>
      <p>ZAKYRON is not a civil registry, medical service, emergency service, or authority that determines legal identity or certifies births and deaths. The public website explains the initiative and its developing work. Archive capabilities are limited to the functions actually made available in the signed-in service. Photographs, recordings, health information, family access, and generated likenesses are not accepted through registration.</p>
      <h2 className="pt-4 text-2xl text-navy">Changes and service limitations</h2>
      <p>Website content and available functions may change as the initiative develops. Do not rely on the website as the sole copy of important personal or historical material. The complete terms, including the accountable operator, applicable law, dispute process, service availability, intellectual-property rules, and formal account-closure process, require legal review and publication before these interim terms are treated as final.</p>
      <p>For information about current data handling, read the <Link href="/privacy" className="text-navy underline decoration-gold underline-offset-4">privacy and website data page</Link>. For account or technical assistance, contact <a href="mailto:support@zakyron.org" className="text-navy underline decoration-gold underline-offset-4">support@zakyron.org</a>.</p>
    </DocumentPage>
  );
}
