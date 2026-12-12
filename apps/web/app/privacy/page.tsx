import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <DocumentPage
      kicker="Privacy"
      title="Private by default. This is not a privacy notice."
      lede="These are design principles for a later service. They do not describe a live processing operation, and they are not legal advice."
    >
      <p>
        Personal records would be private unless a person chooses otherwise. Consent for an archive, family access, health information, research, media, and digital legacy would be separate. One acceptance would not cover all of them.
      </p>
      <p>
        The public atlas would show aggregates. It would not publish a living person&apos;s name or precise location. Health information and legacy media would sit behind their own permissions.
      </p>
      <p>
        People would be able to ask for correction, export, and deletion. Deletion of a profile, withdrawal of consent, and retention of a historical fact are different acts. This preview cannot promise erasure, because it stores nothing.
      </p>
      <p>
        Personal memories and identity records would not be sold. This sentence is an intended principle, not a contract.
      </p>
    </DocumentPage>
  );
}
