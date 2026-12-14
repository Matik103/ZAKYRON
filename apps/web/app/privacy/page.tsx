import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Privacy and trust",
  description: "How ZAKYRON approaches privacy, consent, security, and the rights of people represented in its archive.",
};

export default function PrivacyPage() {
  return (
    <DocumentPage
      kicker="Privacy principles and website data"
      title="A human archive must protect the people whose lives it represents."
      lede="Trust is not a statement on a page. It is a system of boundaries, controls, accountability, and choices that people can understand and exercise. This page explains ZAKYRON's current privacy principles and the limited information handled by the website as presently built. It is not a complete jurisdiction-specific privacy notice, legal advice, or a compliance certification. A fuller notice identifying the accountable operator, applicable legal bases, service providers, retention periods, and individual rights must be completed before the archive accepts sensitive personal information."
    >
      <h2 className="pt-4 text-2xl text-navy">Private by default</h2>
      <p>Personal records, stories, family relationships, photographs, voice recordings, and precise locations belong to the people they describe. They are not public by default. The Human Atlas is designed for appropriately protected aggregate information—not a directory of individuals or a map of private lives.</p>
      <h2 className="pt-4 text-2xl text-navy">Separate, specific choices</h2>
      <p>Keeping a personal archive, sharing an item with family, contributing health information, participating in research, preserving media, and making a digital legacy choice are different decisions. One permission must never unlock all the others. A person should understand the purpose, audience, consequences, and limits before making each choice.</p>
      <h2 className="pt-4 text-2xl text-navy">Collect less. Protect more.</h2>
      <p>Data collection must be limited to a defined purpose. A government identity document or biometric should not be a condition for beginning a provisional personal history. Sensitive identity and health information require stronger justification and protection. Encryption at rest is only one control: access permissions, key management, audit records, backups, staff access, and incident response matter just as much.</p>
      <h2 className="pt-4 text-2xl text-navy">Evidence, correction, and disagreement</h2>
      <p>Records must distinguish information confirmed by the individual, reported by another person, supplied by an authorised institution, or drawn from historical sources. These labels describe provenance, not the value of a life. People need a meaningful way to challenge inaccurate or disputed details, and corrections must be handled without exposing private disputes.</p>
      <h2 className="pt-4 text-2xl text-navy">Research is a separate responsibility</h2>
      <p>Research access must be tied to a defined purpose, reviewed scope, minimum necessary information, time limits, access records, and safeguards against re-identification. A university title or institutional affiliation is not permission to inspect personal histories. De-identification reduces risk; it does not guarantee anonymity.</p>
      <h2 className="pt-4 text-2xl text-navy">Retention, export, and deletion</h2>
      <p>People should be able to understand how to access, correct, export, and request deletion of their information. Withdrawal of optional consent, deletion of a personal account, and retention of a historical record can have different consequences. Those differences must be explained plainly, including any legal or backup limitations. No promise of instant or universal erasure should be made unless it can be technically and legally honoured.</p>
      <h2 className="pt-4 text-2xl text-navy">Children and people in vulnerable circumstances</h2>
      <p>Children require age-appropriate safeguards, careful limits on guardian authority, and a path to progressively control their own records. A child is not a parent&apos;s content. Displacement, poverty, lack of documents, or limited connectivity must not become reasons to exclude a person—or to pressure them into participation.</p>
      <h2 className="pt-4 text-2xl text-navy">Digital legacy requires its own consent</h2>
      <p>Preserving an original photograph, story, or recording is different from allowing someone to access it later. Both are different from creating an AI-generated representation. Any such representation must be separately authorised, clearly labelled, limited, and never described as the person&apos;s consciousness or proof of survival after death.</p>
      <h2 className="pt-4 text-2xl text-navy">The contact channel</h2>
      <p>The contact form asks for your name, email address, optional organisation, inquiry category, and message. The current application forwards inquiries to a Supabase Edge Function for storage in the private contact-inquiries table. The form is not a secure channel for identity documents, health records, or private family histories. Do not include those materials. The website does not currently state a guaranteed response time. The retention period, named operational contact, and full list of service providers must be specified in a complete privacy notice before broader data collection begins.</p>
      <h2 className="pt-4 text-2xl text-navy">Information handled by the current website</h2>
      <p>Account registration asks for an email address, password, optional display name, and acceptance of the Terms of Use and Privacy Policy. Password credentials are handled by Supabase Auth rather than stored in the archive tables. The contact form asks for a name, email address, optional organisation, inquiry category, and message; the current application forwards inquiries to a Supabase Edge Function for storage in a private contact-inquiries table. Do not submit sensitive personal information through either flow.</p>
      <p>The accountable legal operator, applicable jurisdiction and legal bases, complete list of hosting and infrastructure providers, cookie and analytics practices, retention schedule, and named contact for privacy requests still require explicit publication and legal review. This page is not a substitute for that completed notice. Those details must be resolved before broader personal or sensitive-data collection begins.</p>
      <h2 className="pt-4 text-2xl text-navy">Privacy questions and rights requests</h2>
      <p>For privacy questions or requests concerning personal information, contact <a className="text-navy underline decoration-gold underline-offset-4" href="mailto:privacy@zakyron.org">privacy@zakyron.org</a>. Please do not include identity documents, health records, passwords, or other sensitive information in an initial email. This address is a contact channel; it does not by itself establish a verified request process, response deadline, or legal representative.</p>
      <h2 className="pt-4 text-2xl text-navy">No sale of personal memories</h2>
      <p>ZAKYRON&apos;s institutional principle is that personal memories and identity records are not commodities to be sold. Research and public-interest work must have transparent purposes and safeguards; private histories are not a commercial inventory.</p>
      <p>This page explains ZAKYRON&apos;s proposed privacy principles and some current website data flows. It is not a complete jurisdiction-specific privacy notice, lawful-basis assessment, data-protection impact assessment, or compliance determination. A complete notice must be published before the service expands its collection or use of personal archive or health information.</p>
    </DocumentPage>
  );
}
