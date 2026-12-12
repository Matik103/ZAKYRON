import Image from "next/image";
import Link from "next/link";
import { EarthGlobe } from "@/components/earth-globe";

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
            <p className="mt-8 max-w-lg text-sm leading-relaxed text-ivory/65">ZAKYRON is in development. This website explains the proposed institution; it is not yet an operating archive, research service, or population registry.</p>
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
          <HomeBand kicker="Human Atlas" title="Understand humanity beyond borders." body="A public view of carefully sourced, aggregated population information, with gaps and uncertainty made visible. No dataset is connected yet." href="/atlas" action="Explore the atlas" />
          <HomeBand kicker="Human Archive" title="Preserve the stories that make a life." body="A private, person-controlled archive for life records and memories. Accounts, storage, and verification are not yet available." href="/archive" action="Explore the archive" />
          <HomeBand kicker="Mortality Observatory" title="Study loss with scientific care." body="A research environment for mortality, longevity, and preventable harm. No mortality dataset or analytical method is connected yet." href="/research/mortality" action="Explore the observatory" />
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-6 py-20 md:grid-cols-2">
        <div>
          <p className="text-sm tracking-[0.14em] text-gold-deep">Trust before scale</p>
          <h2 className="mt-3 text-3xl text-navy">A human archive must respect the people it represents.</h2>
          <p className="mt-4 leading-relaxed">Personal records would be private by default. Consent for archive, family access, health information, research, media, and digital legacy would be separate. Public research would use appropriately aggregated or de-identified information, with safeguards against re-identification.</p>
          <Link href="/privacy" className="mt-6 inline-flex min-h-11 items-center text-sm text-navy underline decoration-gold underline-offset-4">Read the privacy principles</Link>
        </div>
        <div className="border border-line bg-white/40 p-6">
          <p className="text-sm text-gold-deep">Current status</p>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed">
            <li>No personal accounts or records are being created.</li>
            <li>No births or deaths are being verified.</li>
            <li>No population or mortality dataset is connected.</li>
            <li>No institutional partnerships or certifications are claimed.</li>
            <li>No personal memories or health information should be submitted through this preview.</li>
          </ul>
        </div>
      </section>

      <section className="bg-[#ebe4d6]">
        <div className="mx-auto max-w-4xl px-6 py-16 text-center">
          <h2 className="text-3xl text-navy">Remember humanity. Understand humanity. Help protect humanity.</h2>
          <p className="mt-4 leading-relaxed">The work begins with honesty about what is known, what is missing, and what must be protected.</p>
          <Link href="/mission" className="mt-7 inline-flex min-h-11 items-center bg-navy px-5 text-sm text-ivory">Read the mission</Link>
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
