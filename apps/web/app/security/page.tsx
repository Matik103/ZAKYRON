import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Security",
  description: "How to report a suspected security vulnerability affecting ZAKYRON.",
};

export default function SecurityPage() {
  return (
    <DocumentPage
      kicker="Security"
      title="Protecting human history begins with protecting the systems that hold it."
      lede="Security is a prerequisite for trust. ZAKYRON is developing its technical and operational safeguards in stages, and welcomes responsible reports that help identify weaknesses before they can harm people."
    >
      <aside className="border-l-2 border-gold bg-[#eee8dc] px-5 py-4">
        <p className="font-medium text-navy">Current status</p>
        <p className="mt-2 text-sm leading-relaxed">This page provides a security reporting contact. It is not a claim of independent certification, a published vulnerability disclosure programme with guaranteed response times, or a statement that every planned security control is already deployed.</p>
      </aside>
      <h2 className="pt-4 text-2xl text-navy">Report a suspected vulnerability</h2>
      <p>If you believe you have found a security weakness in a ZAKYRON website or service, contact <a className="text-navy underline decoration-gold underline-offset-4" href="mailto:security@zakyron.org">security@zakyron.org</a>. Include a concise description, the affected page or component, the potential impact, and safe steps to reproduce the issue where possible.</p>
      <h2 className="pt-4 text-2xl text-navy">Please protect people while reporting</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>Do not access, alter, download, or disclose another person&apos;s information.</li>
        <li>Do not perform destructive testing, denial-of-service activity, phishing, or social engineering.</li>
        <li>Do not publish details that could enable exploitation while a report is being assessed.</li>
        <li>Do not include passwords, authentication codes, private records, or unnecessary personal data in your report.</li>
      </ul>
      <h2 className="pt-4 text-2xl text-navy">What to expect</h2>
      <p>Reports are a contact channel, not a guarantee of acknowledgement, a response deadline, a reward, or a particular remediation outcome. Please provide a way to contact you if clarification is needed. ZAKYRON will assess reports as its security response capability develops.</p>
      <h2 className="pt-4 text-2xl text-navy">Account support</h2>
      <p>For ordinary sign-in or website assistance, contact <a className="text-navy underline decoration-gold underline-offset-4" href="mailto:support@zakyron.org">support@zakyron.org</a>. For privacy questions, use <a className="text-navy underline decoration-gold underline-offset-4" href="mailto:privacy@zakyron.org">privacy@zakyron.org</a>.</p>
    </DocumentPage>
  );
}
