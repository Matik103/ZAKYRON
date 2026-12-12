import type { Metadata } from "next";
import Link from "next/link";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "About ZAKYRON",
  description: "The purpose, principles, and current development status of the proposed ZAKYRON human archive.",
};

export default function AboutPage() {
  return (
    <DocumentPage
      kicker="About ZAKYRON"
      title="An effort to preserve the human story across generations."
      lede="ZAKYRON is a founder-led initiative in development. It is being designed as a long-term human archive and research institution, but it is not yet an operating institution or public registry."
    >
      <h2 className="pt-4 text-2xl text-navy">Why the work matters</h2>
      <p>Human history is often preserved through the records of states, institutions, celebrated figures, and major events. The lives of ordinary people are more easily lost: their memories, work, knowledge, relationships, migration, local histories, and contributions. ZAKYRON begins from the belief that every life belongs to the larger story of humanity, whether or not that life entered an official archive.</p>
      <p>The ambition is to connect three responsibilities: preserving personal histories with dignity, understanding population and mortality patterns through reliable evidence, and making that knowledge useful to efforts that protect human life.</p>
      <h2 className="pt-4 text-2xl text-navy">What ZAKYRON is—and is not</h2>
      <p>It is a proposed archive, public knowledge resource, and research environment. It is not intended to replace national civil-registration systems, determine legal identity, issue official birth or death certificates, or become a social network. It must not treat a missing record as proof that a person never existed.</p>
      <p>Personal memory and scientific research are related responsibilities, but they are not the same database or permission. A person&apos;s private story should not become research material simply because it was entrusted to an archive.</p>
      <h2 className="pt-4 text-2xl text-navy">A working identity</h2>
      <p>ZAKYRON is the current working name. It is a coined name with a conceptual association to remembrance and time, not a literal translation or established ancient word. Trademark and domain clearance have not been completed. The emblem and visual system are working design assets, not a registered mark or claim of institutional status.</p>
      <h2 className="pt-4 text-2xl text-navy">A long horizon requires humility</h2>
      <p>A project intended to serve future generations cannot depend on one founder, one software vendor, one storage provider, or one generation&apos;s assumptions. Its eventual governance, legal structure, independent oversight, succession, funding, and preservation strategy must be established before it can responsibly hold sensitive personal histories at scale.</p>
      <p>For now, this website communicates the intended purpose and design. No personal archive, population dataset, research service, or institutional partnership is being represented as operational.</p>
      <p><Link href="/governance" className="text-navy underline decoration-gold underline-offset-4">Read the proposed governance principles</Link> or <Link href="/contact" className="text-navy underline decoration-gold underline-offset-4">make a general inquiry</Link>.</p>
    </DocumentPage>
  );
}
