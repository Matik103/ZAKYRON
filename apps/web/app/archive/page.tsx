import type { Metadata } from "next";
import Link from "next/link";
import { samplePerson } from "@/lib/content";

export const metadata: Metadata = { title: "Archive preview" };

export default function ArchiveOverviewPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Private archive · preview</p>
      <h1 className="mt-3 text-4xl text-navy">Your story, as a layout only.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">
        Sign-in is not operational. The record below is a sample so the private experience can be reviewed. It is not an account, and it is not searchable.
      </p>
      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Evidence" value={samplePerson.evidence} />
        <Stat label="Life status" value={samplePerson.status} />
        <Stat label="Life events" value={String(samplePerson.events.length)} />
      </dl>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <Panel href="/archive/record" title="Human record" body="Name, evidence, and the actions a person would use to correct or export." />
        <Panel href="/archive/timeline" title="Life timeline" body="Three sample events. Dates stay approximate when they are unknown." />
        <Panel href="/archive/library" title="Personal archive" body="One written memory, and empty places where media would go." />
        <Panel href="/archive/consent" title="Consent and privacy" body="Separate choices. Nothing is saved." />
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-gold pt-3">
      <dt className="text-sm text-slate">{label}</dt>
      <dd className="font-data mt-1 text-2xl text-navy">{value}</dd>
    </div>
  );
}

function Panel({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link href={href} className="block border border-line p-5 hover:border-navy">
      <h2 className="text-xl text-navy">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed">{body}</p>
    </Link>
  );
}
