import Image from "next/image";
import Link from "next/link";
import { EarthGlobe } from "@/components/earth-globe";
import { developmentStatus } from "@/lib/content";

export default function HomePage() {
  return (
    <main>
      <section className="home-hero relative isolate overflow-hidden bg-navy text-ivory">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(75,155,145,0.13),transparent_58%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-6 py-16 md:grid-cols-[1.02fr_0.98fr] md:py-20">
          <div className="relative z-[2] max-w-2xl">
            <div className="flex items-center gap-3">
              <Image src="/emblem.png" alt="ZAKYRON emblem" width={62} height={62} priority className="h-[3.875rem] w-[3.875rem] rounded-full object-contain" />
              <p className="text-sm tracking-[0.16em] text-gold">A proposed global human archive</p>
            </div>
            <h1 className="mt-7 text-4xl leading-[1.12] md:text-6xl">Every life is part of humanity&apos;s story.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory/85">Preserve human histories. Understand how people live and die. Help protect the generations still to come.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/atlas" className="inline-flex min-h-12 items-center bg-ivory px-5 text-sm font-medium text-navy transition-colors hover:bg-white">Explore the Human Atlas</Link>
              <Link href="/mission" className="inline-flex min-h-12 items-center border border-ivory/50 px-5 text-sm transition-colors hover:border-gold hover:text-gold">Our mission</Link>
            </div>
            <p className="mt-8 max-w-lg text-sm leading-relaxed text-ivory/65">{developmentStatus}</p>
          </div>
          <div className="relative z-[1] -my-6 md:-my-12">
            <EarthGlobe />
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[0.8fr_1.2fr] md:items-end">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Why this matters</p>
        <div>
          <h2 className="text-3xl text-navy md:text-4xl">Humanity should not lose its memory.</h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed">The history of humanity is not only the history of nations, institutions, and famous events. It is also the history of ordinary people: their lives, work, relationships, knowledge, hardships, and contributions. Much of that history is never preserved in a form future generations can learn from.</p>
        </div>
      </section>

      <section className="border-y border-line">
        <div className="mx-auto grid max-w-6xl md:grid-cols-3">
          <HomeBand kicker="Human Atlas" title="See humanity in place and time." body="A public account of how people are distributed, how populations change, and where the record of that change is thin. The Atlas is meant to show what can be known, and what is still missing." href="/atlas" action="Read about the Atlas" />
          <HomeBand kicker="Human Archive" title="Keep a life from disappearing." body="A private place for a person to hold their own history: events, words, images, and the relationships that give them meaning. What is kept, and who may see it, would remain a personal decision." href="/archive" action="Read about the archive" />
          <HomeBand kicker="Mortality Observatory" title="Learn from the lives that end." body="A research setting for death, longevity, and the harms that might have been prevented. Its purpose is understanding, not a ranking of lives, and not a claim made before the evidence exists." href="/research/mortality" action="Read about the observatory" />
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-6 py-20 md:grid-cols-2">
        <div>
          <p className="text-sm tracking-[0.14em] text-gold-deep">Trust before scale</p>
          <h2 className="mt-3 text-3xl text-navy">A human archive must respect the people it represents.</h2>
          <p className="mt-4 leading-relaxed">A life entrusted to an archive is not raw material for a map or a study. Personal histories would stay private unless a person chose otherwise, and each choice—family, research, health, memory, legacy—would stand on its own. Public knowledge would be built from sources that can be named, checked, and questioned.</p>
          <Link href="/privacy" className="mt-6 inline-flex min-h-11 items-center text-sm text-navy underline decoration-gold underline-offset-4">Read the privacy principles</Link>
        </div>
        <div>
          <p className="text-sm tracking-[0.14em] text-gold-deep">Across generations</p>
          <h2 className="mt-3 text-3xl text-navy">Memory is a duty, not a possession.</h2>
          <p className="mt-4 leading-relaxed">No generation owns the story of the people who came before it. The work of an archive is to carry that story forward without flattening it: to keep names from becoming only numbers, and numbers from pretending to be complete.</p>
          <Link href="/governance" className="mt-6 inline-flex min-h-11 items-center text-sm text-navy underline decoration-gold underline-offset-4">Read about stewardship</Link>
        </div>
      </section>

      <section className="bg-[#ebe4d6]">
        <div className="mx-auto max-w-4xl px-6 py-16 text-center">
          <h2 className="text-3xl text-navy">Remember humanity. Understand humanity. Help protect humanity.</h2>
          <p className="mt-4 leading-relaxed">The work begins with honesty about what is known, what is missing, and what must be protected.</p>
          <Link href="/how-it-works" className="mt-7 inline-flex min-h-11 items-center bg-navy px-5 text-sm text-ivory">See how the work is organised</Link>
        </div>
      </section>
    </main>
  );
}

function HomeBand({ kicker, title, body, href, action }: { kicker: string; title: string; body: string; href: string; action: string }) {
  return (
    <article className="border-line px-6 py-10 md:border-r md:last:border-r-0">
      <p className="text-sm text-gold-deep">{kicker}</p>
      <h2 className="mt-3 text-2xl text-navy">{title}</h2>
      <p className="mt-3 leading-relaxed">{body}</p>
      <Link href={href} className="mt-6 inline-flex min-h-11 items-center text-sm text-navy underline decoration-gold underline-offset-4">{action}</Link>
    </article>
  );
}
