import type { Metadata } from "next";
import { ConsentPanel } from "@/components/consent-panel";

export const metadata: Metadata = { title: "Consent and privacy" };

export default function ConsentPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Consent and privacy</p>
      <h1 className="mt-3 text-4xl text-navy">Each use is a separate choice.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">
        Archive, family, health, research, media, and legacy do not share one switch. Health information is not collected in this preview. Choices stay in the page until you leave.
      </p>
      <div className="mt-8 max-w-2xl">
        <ConsentPanel />
      </div>
    </main>
  );
}
