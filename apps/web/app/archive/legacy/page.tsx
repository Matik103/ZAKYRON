import type { Metadata } from "next";
import { ConsentPanel } from "@/components/consent-panel";

export const metadata: Metadata = { title: "Digital legacy" };

export default function LegacyPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Digital legacy</p>
      <h1 className="mt-3 text-4xl text-navy">Memory, not a recreated person.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">
        Preserve and Remember would be optional and independent. Interact, an AI representation built from someone&apos;s material, is unavailable. If it is ever offered, it must be labelled as generated, and it must not be described as consciousness or survival after death.
      </p>
      <section className="mt-8 border border-dashed border-line p-5">
        <h2 className="text-2xl text-navy">Recorded voice</h2>
        <p className="mt-2 leading-relaxed">
          No recording is stored. A future recording would be something the person said, kept apart from anything a model might later generate.
        </p>
      </section>
      <div className="mt-8 max-w-2xl">
        <h2 className="text-2xl text-navy">Legacy permissions</h2>
        <p className="mt-2 text-sm leading-relaxed">The same separate choices, including the ones this preview cannot enable.</p>
        <div className="mt-4">
          <ConsentPanel />
        </div>
      </div>
    </main>
  );
}
