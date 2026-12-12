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
      lede="These terms cover use of this website and the creation of an account. They are version 2026-12-12. They are not a grant of research use, family access, or publication."
    >
      <h2 className="pt-4 text-2xl text-navy">What an account does</h2>
      <p>Creating an account lets a person sign in after verifying their email. It does not create a human record, a timeline, or a public profile. A display name is optional and is not a legal name.</p>
      <h2 className="pt-4 text-2xl text-navy">What acceptance does not do</h2>
      <p>Accepting these terms and the <Link href="/privacy" className="text-navy underline decoration-gold underline-offset-4">Privacy Policy</Link> does not publish personal information, open a record to other people, invite family, or enroll anyone in research. Each of those remains a separate choice, off until it is made.</p>
      <h2 className="pt-4 text-2xl text-navy">Your responsibility</h2>
      <p>Do not submit another person&apos;s private history, health information, or identity documents through account registration or the contact form. Keep the password to yourself. The sign-in service stores the credential. ZAKYRON does not copy it into an archive table.</p>
      <h2 className="pt-4 text-2xl text-navy">What this website is</h2>
      <p>The website explains the institution and provides a private, provisional archive for a signed-in person. It is not a civil registry or a medical service. Photographs, recordings, health information, and generated likenesses are not accepted through registration.</p>
    </DocumentPage>
  );
}
