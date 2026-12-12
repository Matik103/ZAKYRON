import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Privacy and trust",
  description: "Proposed privacy, consent, security, and data-rights principles for the ZAKYRON human archive.",
};

export default function PrivacyPage() {
  return (
    <DocumentPage
      kicker="Privacy and trust"
      title="A human archive must protect the people whose lives it represents."
      lede="This page describes intended design principles for a future service. It is not a legal privacy notice, does not describe a live data-processing operation, and is not a promise that a service is already secure or available."
    >
      <h2 className="pt-4 text-2xl text-navy">Private by default</h2>
      <p>Personal records, stories, family relationships, photographs, voice recordings, and precise locations would be private by default. A public atlas would use sufficiently aggregated information and safeguards designed to reduce the risk of identifying individuals. Public visibility would never be the default consequence of creating a record.</p>
      <h2 className="pt-4 text-2xl text-navy">Separate, specific choices</h2>
      <p>Identity and record administration, personal archive storage, family access, health information, research participation, media, and digital legacy are distinct purposes. A person should be able to understand each purpose and make a separate choice where consent is the appropriate legal basis. Consent should not be bundled or made a condition of unrelated participation.</p>
      <h2 className="pt-4 text-2xl text-navy">Collect less, protect more</h2>
      <p>A future service should collect only what is necessary for a stated purpose. A government identity document or biometric should not be mandatory merely to begin a provisional personal history. Sensitive health and identity information require additional justification, access controls, and protections. Encryption at rest alone is not sufficient: access, keys, logs, backups, staff permissions, and incident response also matter.</p>
      <h2 className="pt-4 text-2xl text-navy">Evidence and correction</h2>
      <p>Records should distinguish self-confirmed, reported, institutionally verified, and historically documented information. People should be able to challenge inaccurate or disputed details. Corrections should preserve an appropriate audit history without exposing the underlying private information.</p>
      <h2 className="pt-4 text-2xl text-navy">Research safeguards</h2>
      <p>Research access should be reviewed for a defined purpose, limited to the minimum necessary data, time-bound, logged, and subject to publication and re-identification safeguards. A researcher&apos;s institutional affiliation alone should not grant access. De-identification reduces risk but does not guarantee anonymity, particularly when datasets are combined.</p>
      <h2 className="pt-4 text-2xl text-navy">Retention, export, and deletion</h2>
      <p>A future service should explain how people can access, correct, export, and request deletion of their information. These are not always identical rights: withdrawal of optional consent, deletion of a profile, retention of a historical record, and legal retention obligations may have different consequences. Those differences must be explained before a person contributes data.</p>
      <h2 className="pt-4 text-2xl text-navy">Children and vulnerable people</h2>
      <p>Children require age-appropriate safeguards, careful guardian authority, and a path to progressively control their own records. Participation must not expose a child to public identification, profiling, exploitation, or avoidable family conflict. People in vulnerable circumstances must not be pressured to contribute.</p>
      <h2 className="pt-4 text-2xl text-navy">Digital legacy is optional</h2>
      <p>Preserving original material and allowing later access are separate decisions. Any future AI-generated representation would require its own explicit and informed consent, clear labelling, limits on use, and safeguards against deception. It would not be the person&apos;s consciousness or proof of survival after death.</p>
      <h2 className="pt-4 text-2xl text-navy">No sale of personal memories</h2>
      <p>The intended institutional principle is that personal memories and identity records are not commodities to be sold. This statement is a design commitment under consideration, not a binding contract or an assertion about an operational service.</p>
      <h2 className="pt-4 text-2xl text-navy">Current status</h2>
      <p>This preview does not create accounts, accept uploads, or operate a personal archive. No sensitive personal, family, identity, or health information should be submitted through the demonstration forms.</p>
    </DocumentPage>
  );
}
