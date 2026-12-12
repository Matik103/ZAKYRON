import type { Metadata } from "next";
import Link from "next/link";
import { IllustrativeBanner } from "@/components/illustrative-banner";
import { LocalNoticeForm } from "@/components/local-notice-form";

export const metadata: Metadata = {
  title: "Research",
  description: "The proposed research environment. No datasets or researcher access are connected yet.",
};

export default function ResearchPage() {
  return (
    <main>
      <IllustrativeBanner />
      <div className="mx-auto grid max-w-6xl gap-14 px-6 py-14 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-sm tracking-[0.14em] text-gold-deep">Research and insights</p>
          <h1 className="mt-3 text-4xl text-navy md:text-5xl">Evidence that respects the people behind it.</h1>
          <p className="mt-4 text-lg leading-relaxed">ZAKYRON&apos;s proposed research environment is intended to support careful study of population change, mortality, health, longevity, and inequalities. Research access would be purpose-limited, reviewed, logged, and separated from private personal archives.</p>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            <li className="py-4"><Link href="/research/mortality" className="text-navy underline decoration-gold underline-offset-4">Mortality Observatory</Link><p className="mt-1 text-sm">Explore the questions, definitions, and standards required for responsible mortality analysis.</p></li>
            <li className="py-4"><Link href="/atlas" className="text-navy underline decoration-gold underline-offset-4">Human Atlas</Link><p className="mt-1 text-sm">Understand the planned public view of sourced and aggregated population information.</p></li>
          </ul>
          <h2 className="mt-10 text-2xl text-navy">Research boundaries</h2>
          <p className="mt-3 leading-relaxed">A research purpose does not justify access to names, voice recordings, family stories, precise personal locations, or identifiable health records. Any future dataset must have a documented legal basis, defined scope, minimum necessary fields, review conditions, retention rules, and an auditable export process.</p>
          <p className="mt-4 leading-relaxed">No researcher accounts, datasets, or exports are available in this preview.</p>
        </div>
        <section className="border border-line bg-white/50 p-6">
          <h2 className="text-2xl text-navy">Institutional inquiries</h2>
          <p className="mt-2 text-sm leading-relaxed">This local form demonstrates the intended inquiry fields. It does not submit, store, or transmit a request. Please do not enter confidential research or personal information.</p>
          <div className="mt-6"><LocalNoticeForm submitLabel="Preview inquiry" heldMessage="Nothing was sent. Institutional and research access workflows are not operational." fields={[{ name: "institution", label: "Institution name (illustrative only)" }, { name: "purpose", label: "Area of interest (do not include confidential information)", multiline: true }]} /></div>
        </section>
      </div>
    </main>
  );
}
