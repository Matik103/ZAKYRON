import Image from "next/image";
import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <section className="navy-focus bg-navy text-ivory">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-6 py-20 text-center md:py-28">
          <Image
            src="/emblem.png"
            alt="Working ZAKYRON emblem: a gold seal with the Earth and human figures."
            width={176}
            height={176}
            priority
            className="mix-blend-lighten"
          />
          <p className="mt-8 text-sm tracking-[0.16em] text-gold">The global archive of humanity</p>
          <h1 className="mt-4 text-4xl leading-tight md:text-6xl">Every life is part of humanity&apos;s story.</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ivory/90">
            Preserve human existence. Understand life. Protect our shared future.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/atlas" className="inline-flex min-h-11 items-center bg-ivory px-5 text-sm text-navy">
              Explore atlas
            </Link>
            <Link href="/archive" className="inline-flex min-h-11 items-center border border-ivory px-5 text-sm">
              Preview archive
            </Link>
          </div>
          <p className="mt-8 max-w-md text-sm leading-relaxed text-ivory/75">
            Working preview. The name awaits trademark clearance. No live census is connected, and this page does not identify any person.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[0.8fr_1.2fr] md:items-end">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Why this exists</p>
        <div>
          <h2 className="text-3xl text-navy md:text-4xl">Humanity should not lose the lives it failed to write down.</h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed">
            Nations, institutions, and famous events already have archives. Ordinary lives often do not. ZAKYRON is proposed as a place to preserve those histories, to study how people live and die, and to keep that knowledge useful for the people who come later.
          </p>
        </div>
      </section>

      <section className="border-y border-line">
        <div className="mx-auto grid max-w-6xl md:grid-cols-3">
          <HomeBand
            kicker="Human Atlas"
            title="See population patterns, not people."
            body="The public view is reserved for aggregated information, and only after a reviewed source is attached. This preview uses labelled sample figures."
            href="/atlas"
            action="Open the atlas"
          />
          <HomeBand
            kicker="Human Archive"
            title="A private record, still only a preview."
            body="The archive screens show one illustrative life. Nothing is saved, and sign-in is not operational."
            href="/archive"
            action="Preview the archive"
          />
          <HomeBand
            kicker="Mortality observatory"
            title="Understand loss without turning it into a score."
            body="Cause groupings in this preview are samples. Preventable mortality stays withheld until a published method is cited."
            href="/research/mortality"
            action="View the observatory"
          />
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-6 py-20 md:grid-cols-[1fr_1fr]">
        <div>
          <h2 className="text-3xl text-navy">Records would belong to the people they describe.</h2>
          <p className="mt-4 leading-relaxed">
            Consent is separate for a personal archive, family access, health information, research, media, and digital legacy. A public light is not a public identity. An AI representation is not part of this preview, and it must never be described as a person&apos;s continued life.
          </p>
        </div>
        <div className="border border-line bg-white/40 p-6">
          <p className="text-sm text-gold-deep">Not in operation</p>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed">
            <li>No account is created.</li>
            <li>No birth or death is verified.</li>
            <li>No institution has partnered with ZAKYRON.</li>
            <li>No dataset from the World Health Organization, the United Nations, or any other body is loaded.</li>
          </ul>
        </div>
      </section>
    </main>
  );
}

function HomeBand({
  kicker,
  title,
  body,
  href,
  action,
}: {
  kicker: string;
  title: string;
  body: string;
  href: string;
  action: string;
}) {
  return (
    <article className="border-line px-6 py-10 md:border-r md:last:border-r-0">
      <p className="text-sm text-gold-deep">{kicker}</p>
      <h2 className="mt-3 text-2xl text-navy">{title}</h2>
      <p className="mt-3 leading-relaxed">{body}</p>
      <Link href={href} className="mt-6 inline-flex min-h-11 items-center text-sm text-navy underline decoration-gold underline-offset-4">
        {action}
      </Link>
    </article>
  );
}
