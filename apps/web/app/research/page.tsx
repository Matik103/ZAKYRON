import type { Metadata } from "next";
import Link from "next/link";
import { IllustrativeBanner } from "@/components/illustrative-banner";
import { LocalNoticeForm } from "@/components/local-notice-form";

export const metadata: Metadata = {
  title: "Research",
  description: "Preview of the research environment. Access is not operational.",
};

export default function ResearchPage() {
  return (
    <main>
      <IllustrativeBanner />
      <div className="mx-auto grid max-w-6xl gap-14 px-6 py-14 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-sm tracking-[0.14em] text-gold-deep">ZAKYRON Intelligence</p>
          <h1 className="mt-3 text-4xl text-navy md:text-5xl">Research that cannot see a private life.</h1>
          <p className="mt-4 text-lg leading-relaxed">
            The research environment is for approved, scoped, aggregate or de-identified work. It is not connected to the personal archive. There is no researcher account in this preview.
          </p>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            <li className="py-4">
              <Link href="/research/mortality" className="text-navy underline decoration-gold underline-offset-4">
                Mortality observatory
              </Link>
              <p className="mt-1 text-sm">Sample cause groupings. Preventable mortality is withheld.</p>
            </li>
            <li className="py-4">
              <Link href="/atlas" className="text-navy underline decoration-gold underline-offset-4">
                Human Atlas
              </Link>
              <p className="mt-1 text-sm">The public aggregate view. Still illustrative.</p>
            </li>
          </ul>
          <h2 className="mt-10 text-2xl text-navy">What a researcher would not receive</h2>
          <p className="mt-3 leading-relaxed">
            Voice recordings, family stories, health details, precise locations, and names. A future export would be logged. This preview creates no export.
          </p>
        </div>
        <section className="border border-line bg-white/50 p-6">
          <h2 className="text-2xl text-navy">Request access</h2>
          <p className="mt-2 text-sm leading-relaxed">
            The form checks that the fields are filled, then stops. It does not create an account or send the request.
          </p>
          <div className="mt-6">
            <LocalNoticeForm
              submitLabel="Submit request"
              heldMessage="Nothing was sent. Research access is not operational in this preview."
              fields={[
                { name: "institution", label: "Institution" },
                { name: "purpose", label: "Research purpose", multiline: true },
              ]}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
