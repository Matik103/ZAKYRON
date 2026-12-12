import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Mortality Observatory",
  description: "ZAKYRON&apos;s research framework for understanding mortality, longevity, and preventable harm through evidence.",
};

export default function MortalityPage() {
  return (
    <main>
      <article className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Mortality Observatory</p>
        <h1 className="mt-3 text-4xl text-navy md:text-5xl">To understand a people, look at how their lives end—and what could protect the living.</h1>
        <p className="mt-5 text-lg leading-relaxed">Death is a private event and a public pattern. The Mortality Observatory is ZAKYRON&apos;s research framework for understanding that pattern: how mortality changes across age, place, and time; what causes are documented; where the record is incomplete; and where better protection may make a difference.</p>
        <aside className="mt-8 border-l-2 border-gold bg-[#eee8dc] px-5 py-4">
          <p className="font-medium text-navy">Current publication status</p>
          <p className="mt-2 text-sm leading-relaxed">No live mortality dashboard or ZAKYRON mortality dataset is presented on this page. It sets out the questions and standards that must guide the Observatory before comparative findings are published.</p>
        </aside>
        <h2 className="pt-10 text-2xl text-navy">The questions worth asking</h2>
        <ul className="list-disc space-y-3 pl-6">
          <li>How do patterns of death differ by age, place, and period—and which differences reflect reality rather than gaps in reporting?</li>
          <li>Where is the cause of death known, and where is the record too weak to support a confident conclusion?</li>
          <li>How do changes in medical classification affect comparisons across years?</li>
          <li>Which deaths may be classified as preventable, and under whose published definition?</li>
          <li>How can evidence guide protection without pretending a table explains an individual life?</li>
        </ul>
        <h2 className="pt-8 text-2xl text-navy">Longevity is not a single number</h2>
        <p>Life expectancy, healthy life expectancy, deaths from a named cause, and deaths classified as preventable answer different questions. They use different denominators and fail in different ways. Each measure needs its own definition, period, and explanation of what it cannot say.</p>
        <h2 className="pt-8 text-2xl text-navy">Preventable is a careful word</h2>
        <p>Some deaths may have been delayed or avoided through vaccination, safer birth, timely treatment, clean water, safer environments, or a less violent world. Saying so requires a published method: an agreed classification, age limits, and appropriate context. A cause written on a certificate does not, by itself, prove that an individual death was preventable.</p>
        <p>The purpose of this analysis is practical: to identify where action may still protect the living. It is not a verdict on the dead or a score by which countries are shamed.</p>
        <h2 className="pt-8 text-2xl text-navy">Silence in the record</h2>
        <p>Many deaths are never registered. Many causes are never certified by someone trained to name them. In those places, a low number can mean a safer life—or it can mean a life that ended without paperwork. The Observatory must be able to distinguish those possibilities before publishing comparisons.</p>
        <p className="pt-8">The <Link href="/methodology" className="text-navy underline decoration-gold underline-offset-4">methodology</Link> sets the standard: findings must carry sources, definitions, uncertainty, and limitations alongside them.</p>
      </article>
    </main>
  );
}
