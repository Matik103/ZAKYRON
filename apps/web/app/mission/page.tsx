import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Our mission",
  description: "Remember humanity, understand humanity, and help protect humanity.",
};

export default function MissionPage() {
  return (
    <DocumentPage
      kicker="Our mission"
      title="Remember humanity. Understand humanity. Help protect humanity."
      lede="Every life is part of humanity&apos;s story. ZAKYRON brings human memory, evidence, and research into one enduring mission: to preserve what matters, understand the conditions shaping human life, and help protect the generations that follow."
    >
      <aside className="border-l-2 border-gold bg-[#eee8dc] px-5 py-4"><p className="font-medium text-navy">A mission under development</p><p className="mt-2 text-sm leading-relaxed">These statements describe the purpose and standards guiding ZAKYRON&apos;s work. They are commitments to build toward, not a claim that a global archive, complete population record, or operational research institution already exists.</p></aside>
      <h2 className="pt-4 text-2xl text-navy">Remember humanity</h2>
      <p>Preserve individual histories and contributions that might otherwise disappear. Make room for the ordinary lives that rarely enter official archives: the work people do, the knowledge they pass on, the places they leave, the relationships they build, and the memories that give a life its meaning.</p>
      <p>A person&apos;s record must never reduce them to a number, a diagnosis, a government identifier, or a date of death. It must leave room for uncertainty, multiple perspectives, correction, and the dignity of a life that no database can fully contain.</p>
      <h2 className="pt-4 text-2xl text-navy">Understand humanity</h2>
      <p>Build a clearer picture of how people live, move, age, and die. Study population change, mortality, longevity, health inequalities, and the quality and coverage of the records on which those questions depend. Every published finding must show its sources, methods, uncertainty, and limitations.</p>
      <p>Births and deaths are not recorded with equal completeness everywhere. Delayed, incomplete, or absent records must be acknowledged. Estimates must be labelled as estimates; observed information must not be presented as universal truth.</p>
      <h2 className="pt-4 text-2xl text-navy">Help protect humanity</h2>
      <p>Make trustworthy evidence more accessible to researchers, public institutions, communities, and people working to reduce preventable suffering. The purpose is not to rank the value of lives or assign blame. It is to help identify where risks, inequalities, and gaps in protection deserve attention.</p>
      <h2 className="pt-4 text-2xl text-navy">Principles that guide the work</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>Human dignity comes before data collection.</li>
        <li>Participation must be informed, accessible, and voluntary where consent is the appropriate basis.</li>
        <li>Private personal histories are not public research material by default.</li>
        <li>Evidence, uncertainty, and missing information must be described honestly.</li>
        <li>Scientific independence and public accountability must be protected.</li>
        <li>No generation owns humanity&apos;s memory; each is a temporary custodian.</li>
      </ul>
      <h2 className="pt-4 text-2xl text-navy">A mission with boundaries</h2>
      <p>ZAKYRON does not replace civil registration, determine legal identity, or issue official birth and death certificates. It does not claim that every life can be documented or every record verified. It does not describe an AI-generated representation as a person&apos;s consciousness or survival. Those boundaries protect the credibility of the mission.</p>
    </DocumentPage>
  );
}
