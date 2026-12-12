import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Mortality Observatory",
  description: "Why ZAKYRON intends to study death, longevity, and preventable harm, and the care that study requires.",
};

export default function MortalityPage() {
  return (
    <main>
      <article className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Mortality Observatory</p>
        <h1 className="mt-3 text-4xl text-navy md:text-5xl">To understand a people, look at how their lives end.</h1>
        <p className="mt-5 text-lg leading-relaxed">Death is a private event and a public pattern. The Mortality Observatory exists for the pattern: who dies, at what ages, from which causes, in which places, and where a different protection might have changed the outcome. It exists so that grief is not the only record we keep.</p>

        <h2 className="pt-10 text-2xl text-navy">The questions worth asking</h2>
        <ul className="list-disc space-y-3 pl-6">
          <li>How do patterns of death differ by age, place, and period, and which of those differences are real rather than artefacts of how deaths are written down?</li>
          <li>Where is the cause of death known, and where is the record too weak to support a confident sentence?</li>
          <li>How should a change in medical classification be shown, so that a new name for an old condition is not mistaken for a new epidemic?</li>
          <li>Which deaths may be called preventable, and under whose published definition?</li>
          <li>How can evidence guide protection without pretending that a table explains a particular life?</li>
        </ul>

        <h2 className="pt-8 text-2xl text-navy">Longevity is not a single number</h2>
        <p>Life expectancy, years lived in good health, deaths from a named cause, and deaths judged preventable answer different questions. They use different denominators and fail in different ways. An observatory that treats them as interchangeable will mislead the people who rely on it. Each measure needs its own definition, its own period, and a reader who is told what it cannot say.</p>

        <h2 className="pt-8 text-2xl text-navy">Preventable is a careful word</h2>
        <p>Some deaths might have been delayed or avoided through vaccination, safer birth, treatment, clean water, or a less violent world. Saying so requires a published method: an agreed list, age limits, and a health-system context. A cause written on a certificate does not, by itself, prove that one person&apos;s death was preventable. The observatory will not use that word until it can show the method behind it.</p>
        <p>The point of the word, when it is earned, is practical. It marks where effort could still protect the living. It is not a verdict on the dead, and it is not a score by which countries are shamed.</p>

        <h2 className="pt-8 text-2xl text-navy">Silence in the record</h2>
        <p>Many deaths are never registered. Many causes are never certified by someone trained to name them. In those places a low number can mean a safer life, or it can mean a life that ended without paperwork. The observatory has to be able to tell those apart, or it should not publish the comparison.</p>

        <p className="pt-8">
          The rules for that honesty are set out in the <Link href="/methodology" className="text-navy underline decoration-gold underline-offset-4">methodology</Link>. Findings will appear here only when a source and a method can be cited beside them.
        </p>
      </article>
    </main>
  );
}
