import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Research",
  description: "The research responsibilities ZAKYRON intends to accept, and the boundaries around personal memory.",
};

export default function ResearchPage() {
  return (
    <main>
      <article className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Research</p>
        <h1 className="mt-3 text-4xl text-navy md:text-5xl">Knowledge about humanity has to be earned.</h1>
        <p className="mt-5 text-lg leading-relaxed">ZAKYRON&apos;s research responsibility is to study how people live, move, age, and die, and to publish that study in a form other people can trust. The work is scientific. It is also moral, because the material is human life.</p>

        <h2 className="pt-10 text-2xl text-navy">What the institution would study</h2>
        <p>Population change. Mortality and its causes. Longevity. Inequality in health and in the chance of being counted at all. The quality of the records on which those questions depend. These are not separate hobbies. A society that cannot see how its people die is poorly placed to protect the people still living.</p>
        <p>The first expression of that work is the <Link href="/research/mortality" className="text-navy underline decoration-gold underline-offset-4">Mortality Observatory</Link>. The public geographic expression is the <Link href="/atlas" className="text-navy underline decoration-gold underline-offset-4">Human Atlas</Link>.</p>

        <h2 className="pt-8 text-2xl text-navy">A standard, not a dashboard</h2>
        <p>Research here is not a login, a chart with no source, or a number offered because a page looked empty. A result, when one exists, should carry its source, its period, its definitions, its uncertainty, and its limits. Methods that cannot be explained should not be published. Findings that cannot survive a correction should not be defended.</p>
        <p>The <Link href="/methodology" className="text-navy underline decoration-gold underline-offset-4">methodology</Link> sets that expectation before any figure is allowed to stand.</p>

        <h2 className="pt-8 text-2xl text-navy">Memory and research are not the same door</h2>
        <p>A person who keeps a private history is not, by that act, a research subject. Names, family stories, voice, photographs, precise locations, and identifiable health records are not a researcher&apos;s starting point. If research use is ever appropriate, it would be a separate decision: a defined purpose, the minimum information that purpose requires, a limited time, a written record of access, and a real chance to say no.</p>
        <p>Affiliation with a university or a ministry would not be a key. The question is the work, the safeguard, and the person whose life is involved.</p>

        <h2 className="pt-8 text-2xl text-navy">Who the work is for</h2>
        <p>Researchers, public institutions, communities, and anyone trying to reduce preventable harm. The aim is not to rank countries for spectacle or to assign blame to the dead. It is to make the evidence clear enough that protection can be argued from something sturdier than impression.</p>
        <p>That work has not opened. There is no application to file and no dataset to receive. The pages here describe the duty, so that the institution is built to meet it.</p>
      </article>
    </main>
  );
}
