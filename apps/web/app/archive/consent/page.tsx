import type { Metadata } from "next";
import { ConsentPanel } from "@/components/consent-panel";

export const metadata: Metadata = { title: "Consent and privacy" };

export default function ConsentPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Consent and privacy</p>
      <h1 className="mt-3 text-4xl text-navy">Each use must be a separate, understandable choice.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Consent should be informed, specific, freely given, and possible to withdraw. Agreeing to preserve a personal story must not also authorize research, family access, health processing, public display, or digital legacy.</p>
      <div className="mt-8 max-w-2xl border border-gold/60 bg-[#f3ead4] p-5"><h2 className="text-lg text-navy">Preview only</h2><p className="mt-2 text-sm leading-relaxed">The controls below demonstrate separate categories. They do not save a preference, create legal consent, or change access to any record.</p></div>
      <div className="mt-8 max-w-2xl"><ConsentPanel /></div>
      <section className="mt-10 max-w-2xl">
        <h2 className="text-2xl text-navy">Consent is an ongoing relationship</h2>
        <p className="mt-3 leading-relaxed">A future service must explain who can access information, for what purpose, for how long, and under which legal basis. It must provide accessible ways to review permissions, withdraw optional consent, request correction, and understand any retention that law or legitimate archival obligations may require.</p>
      </section>
    </main>
  );
}
