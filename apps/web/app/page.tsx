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
              <p className="text-sm tracking-[0.16em] text-gold">A GLOBAL HUMAN ARCHIVE</p>
            </div>
            <h1 className="mt-7 text-4xl leading-[1.12] md:text-6xl">Every life is part of humanity&apos;s story.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory/85">Preserve the stories that make us human. Understand how people live and die. Turn knowledge into a responsibility to protect the generations still to come.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/atlas" className="inline-flex min-h-12 items-center bg-ivory px-5 text-sm font-medium text-navy transition-colors hover:bg-white">Explore the Human Atlas</Link>
              <Link href="/mission" className="inline-flex min-h-12 items-center border border-ivory/50 px-5 text-sm transition-colors hover:border-gold hover:text-gold">Discover our mission</Link>
            </div>
            <p className="mt-8 max-w-lg text-sm leading-relaxed text-ivory/65">A global effort to preserve human memory, advance understanding, and make the story of humanity more complete.</p>
          </div>
          <div className="relative z-[1] -my-6 md:-my-12"><EarthGlobe /></div>
        </div>
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
      </section>

      <section className="border-b border-line bg-[#eee8dc]"><div className="mx-auto max-w-6xl px-6 py-5"><p className="text-sm font-medium text-navy">Where the work stands</p><p className="mt-1 max-w-4xl text-sm leading-relaxed text-ink">The public website is live. The Human Atlas and research pages currently explain their purpose and evidence standards; they do not yet publish a live ZAKYRON population database or mortality dataset. Private archive capabilities are being developed in stages, with sensitive submissions kept closed until the required safeguards are ready.</p></div></section>\n      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[0.8fr_1.2fr] md:items-end">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Why this matters</p>
        <div>
          <h2 className="text-3xl text-navy md:text-4xl">Humanity should not lose its memory.</h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed">The history of humanity is not only the history of nations, institutions, and celebrated events. It is also the history of ordinary people: their lives, work, relationships, knowledge, hardships, and contributions. Much of that history is never preserved in a form future generations can learn from.</p>
        </div>
      </section>

      <section className="border-y border-line">
        <div className="mx-auto grid max-w-6xl md:grid-cols-3">
          <HomeBand kicker="Human Atlas" title="See humanity beyond borders." body="Explore the geography and changing patterns of human life through evidence that can be examined, understood, and questioned. The Atlas is designed to make the global picture more accessible without exposing individual lives." href="/atlas" action="Explore the Human Atlas" />
          <HomeBand kicker="Human Archive" title="Every life carries a story." body="A person's history is more than an entry in a register. The Human Archive is built around personal stories, life events, knowledge, and memories—with dignity, privacy, and individual choice at its centre." href="/archive" action="Discover the Human Archive" />
          <HomeBand kicker="Mortality Observatory" title="Understand loss. Help protect life." body="Study mortality, longevity, and the conditions behind preventable suffering. Better evidence can help communities and institutions understand where protection is needed most." href="/research/mortality" action="Explore the Observatory" />
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-6 py-20 md:grid-cols-2">
        <div>
          <p className="text-sm tracking-[0.14em] text-gold-deep">Trust before scale</p>
          <h2 className="mt-3 text-3xl text-navy">The people behind the data always come first.</h2>
          <p className="mt-4 leading-relaxed">A life entrusted to an archive is not raw material for a map or a study. Personal histories belong to the people they represent. Research requires its own purpose and safeguards. Public knowledge must be grounded in sources that can be named, checked, and questioned.</p>
          <Link href="/privacy" className="mt-6 inline-flex min-h-11 items-center text-sm text-navy underline decoration-gold underline-offset-4">Our privacy and trust principles</Link>
        </div>
        <div>
          <p className="text-sm tracking-[0.14em] text-gold-deep">Across generations</p>
          <h2 className="mt-3 text-3xl text-navy">Memory is a duty, not a possession.</h2>
          <p className="mt-4 leading-relaxed">No generation owns the story of the people who came before it. Each generation inherits a responsibility: to preserve what can be saved, to question what is uncertain, and to pass on knowledge without taking ownership of the lives it represents.</p>
          <Link href="/governance" className="mt-6 inline-flex min-h-11 items-center text-sm text-navy underline decoration-gold underline-offset-4">Our approach to stewardship</Link>
        </div>
      </section>

      <section className="bg-[#ebe4d6]">
        <div className="mx-auto max-w-4xl px-6 py-16 text-center">
          <h2 className="text-3xl text-navy">Remember humanity. Understand humanity. Help protect humanity.</h2>
          <p className="mt-4 leading-relaxed">A more complete human story can help us understand our past, see our present more clearly, and make wiser choices for the future.</p>
          <Link href="/contact" className="mt-7 inline-flex min-h-11 items-center bg-navy px-5 text-sm text-ivory">Become part of the conversation</Link>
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
