import type { Metadata } from "next";
import Link from "next/link";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "About ZAKYRON",
  description: "The mission, institutional direction, and principles behind ZAKYRON&apos;s global human archive.",
};

export default function AboutPage() {
  return (
    <DocumentPage
      kicker="About ZAKYRON"
      title="A living record of humanity. A responsibility to the generations that follow."
      lede="ZAKYRON is a global human archive and human-development intelligence initiative. We exist to preserve the histories and contributions of people, understand the conditions that shape human life and death, and help make that knowledge useful in protecting future generations."
    >
      <h2 className="pt-4 text-2xl text-navy">Why ZAKYRON exists</h2>
      <p>Humanity has kept records of empires, borders, institutions, and celebrated figures. Yet the lives of ordinary people—their work, knowledge, relationships, journeys, struggles, discoveries, and memories—are far easier to lose. Many people are absent from formal records altogether. Their absence from a database does not mean their lives did not matter, or that they did not exist.</p>
      <p>ZAKYRON starts from a simple conviction: every human life belongs to the story of humanity. Preserving that story is not nostalgia. It is how future generations gain a fuller understanding of where they came from, what shaped their world, and what can be learned from the lives that came before them.</p>
      <h2 className="pt-4 text-2xl text-navy">Three connected responsibilities</h2>
      <p><strong>Remember humanity.</strong> Preserve individual histories, knowledge, and contributions with dignity, context, and respect for the people whose stories they are.</p>
      <p><strong>Understand humanity.</strong> Study population change, mortality, longevity, health inequalities, and the quality of the records on which those insights depend.</p>
      <p><strong>Help protect humanity.</strong> Make credible evidence more accessible to researchers, communities, and institutions working to reduce preventable suffering and strengthen human wellbeing.</p>
      <h2 className="pt-4 text-2xl text-navy">One mission. Distinct responsibilities.</h2>
      <p>The Human Atlas presents carefully sourced, protected population knowledge. The Human Archive is designed around personal histories and the choices of the people represented. ZAKYRON Intelligence brings together research and analysis under defined scientific and privacy safeguards. These responsibilities belong to one mission, but personal records are not automatically research data, and private memories are never public by default.</p>
      <h2 className="pt-4 text-2xl text-navy">A global perspective</h2>
      <p>Humanity cannot be understood through the records of a few countries alone. ZAKYRON recognises the uneven reality of civil registration, health reporting, historical archives, language, displacement, and access to technology. We aim to make room for lives that formal systems have overlooked, while being transparent about what can be verified, what is reported, and what remains unknown.</p>
      <h2 className="pt-4 text-2xl text-navy">Built for stewardship across generations</h2>
      <p>No generation owns the memory of humanity. Each generation is a temporary custodian, responsible for preserving it and making it more useful to those who follow. That responsibility requires independent oversight, strong privacy protections, scientific integrity, durable funding, transparent decisions, and a succession plan that does not depend on one founder or one technology provider.</p>
      <h2 className="pt-4 text-2xl text-navy">Our identity</h2>
      <p>ZAKYRON is the institution&apos;s working name and identity. Its public purpose is larger than any single product: to build a trusted place for human memory and a more complete understanding of human life. We welcome the researchers, archivists, communities, institutions, and individuals who can help make that purpose meaningful.</p>
      <p>Explore our <Link href="/mission" className="text-navy underline decoration-gold underline-offset-4">mission</Link>, <Link href="/methodology" className="text-navy underline decoration-gold underline-offset-4">evidence standards</Link>, <Link href="/governance" className="text-navy underline decoration-gold underline-offset-4">stewardship principles</Link>, and <Link href="/contact" className="text-navy underline decoration-gold underline-offset-4">contact page</Link>.</p>
    </DocumentPage>
  );
}
