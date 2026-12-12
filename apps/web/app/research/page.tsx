import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Research and insights",
  description: "ZAKYRON&apos;s research mission: population change, mortality, longevity, and the evidence needed to protect human life.",
};

export default function ResearchPage() {
  return (
    <main>
      <article className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Research and insights</p>
        <h1 className="mt-3 text-4xl text-navy md:text-5xl">Knowledge about humanity has to be earned.</h1>
        <p className="mt-5 text-lg leading-relaxed">ZAKYRON&apos;s research mission is to understand how people live, move, age, and die—and to make that understanding useful to the people working to protect life. The questions are scientific. The responsibility is human.</p>
        <aside className="mt-8 border-l-2 border-gold bg-[#eee8dc] px-5 py-4">
          <p className="font-medium text-navy">Research publication status</p>
          <p className="mt-2 text-sm leading-relaxed">This section describes ZAKYRON&apos;s research priorities and publication standard. It is not a live research portal and does not currently publish an institutional dataset or a catalogue of completed studies. Research findings will be presented with traceable sources, methods, uncertainty, and limitations.</p>
        </aside>
        <h2 className="pt-10 text-2xl text-navy">Questions that matter</h2>
        <p>Population change. Mortality and its causes. Longevity. Inequality in health and in the chance of being counted at all. The quality of the records on which those questions depend. A society that cannot see how its people die is poorly placed to protect the people still living.</p>
        <p>The <Link href="/research/mortality" className="text-navy underline decoration-gold underline-offset-4">Mortality Observatory</Link> focuses on patterns of death, longevity, and preventable harm. The <Link href="/atlas" className="text-navy underline decoration-gold underline-offset-4">Human Atlas</Link> provides the geographic lens through which population and change can be understood.</p>
        <h2 className="pt-8 text-2xl text-navy">A standard, not just a dashboard</h2>
        <p>A chart without a source is not evidence. A number without a definition can mislead. Every research result must carry its source, period, definitions, method, uncertainty, and limitations. Findings must be open to correction and scrutiny.</p>
        <p>Our <Link href="/methodology" className="text-navy underline decoration-gold underline-offset-4">methodology</Link> sets the standard for evidence and publication.</p>
        <h2 className="pt-8 text-2xl text-navy">Memory and research are separate</h2>
        <p>A person who preserves a private history does not thereby become a research subject. Names, family stories, voice, photographs, precise locations, and identifiable health records are not a researcher&apos;s starting point. Research requires a separate purpose, lawful basis, appropriate review, minimum necessary information, and safeguards that can be independently examined.</p>
        <h2 className="pt-8 text-2xl text-navy">Who this work serves</h2>
        <p>Researchers, public institutions, communities, and people trying to reduce preventable harm. The aim is not to rank countries for spectacle or assign blame to the dead. It is to make evidence clear enough that protection can be argued from something sturdier than impression.</p>
        <p className="pt-8">Research partnerships and institutional inquiries are welcome through our <Link href="/contact" className="text-navy underline decoration-gold underline-offset-4">contact page</Link>.</p>
      </article>
    </main>
  );
}
