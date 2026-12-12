import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Mission",
  description: "Remember humanity, understand humanity, and help protect humanity.",
};

export default function MissionPage() {
  return (
    <DocumentPage
      kicker="Our mission"
      title="Remember humanity. Understand humanity. Help protect humanity."
      lede="Every life is part of humanity's story. ZAKYRON is being designed to preserve that story, study the conditions that shape human life and death, and help future generations act on better evidence."
    >
      <h2 className="pt-4 text-2xl text-navy">Remember humanity</h2>
      <p>Preserve individual histories and contributions that might otherwise disappear. Give people a way to record their lives in their own words, retain meaningful memories, and decide what should remain private, what may be shared, and what—if anything—may be preserved for future generations.</p>
      <p>A record should never reduce a person to a number, a diagnosis, a government identifier, or a date of death. It should make room for uncertainty, multiple perspectives, correction, and the dignity of a life that cannot be fully captured by a database.</p>
      <h2 className="pt-4 text-2xl text-navy">Understand humanity</h2>
      <p>Build a careful picture of how people live, move, age, and die. Study population change, mortality, longevity, health inequalities, and the quality and coverage of available records. Publish methods, source information, uncertainty, and limitations alongside any result.</p>
      <p>Countries and communities differ in their ability to register births, deaths, and causes of death. Delayed, incomplete, or absent records must be acknowledged. Estimates must be labelled as estimates, and observed information must not be presented as universal truth.</p>
      <h2 className="pt-4 text-2xl text-navy">Help protect humanity</h2>
      <p>Make trustworthy evidence more accessible to researchers, public institutions, communities, and people working to reduce preventable suffering. The purpose is not to rank the value of lives or assign blame. It is to help identify where risks, inequalities, and gaps in protection deserve attention.</p>
      <h2 className="pt-4 text-2xl text-navy">Principles that govern the mission</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>Human dignity is more important than data collection.</li>
        <li>Participation must be informed, voluntary where consent is the basis, and accessible.</li>
        <li>Private personal histories are not public research material by default.</li>
        <li>Evidence, uncertainty, and missing information must be described honestly.</li>
        <li>Scientific independence and public accountability must be protected.</li>
        <li>No generation owns humanity&apos;s memory; each is a temporary custodian.</li>
      </ul>
      <h2 className="pt-4 text-2xl text-navy">What this mission does not promise</h2>
      <p>ZAKYRON cannot promise that every human life will be recorded, that every record can be verified, or that digital storage can guarantee permanence. It does not claim that an AI-generated representation preserves a person&apos;s consciousness. These limits must remain visible as the work develops.</p>
    </DocumentPage>
  );
}
