import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Human Archive" };

const destinations = [
  { href: "/archive/record", title: "My human record", body: "Understand what a personal record would contain, how its evidence status is described, and how a person could request a correction." },
  { href: "/archive/timeline", title: "Life timeline", body: "Explore a considered structure for recording life events while keeping uncertain dates and sources visible." },
  { href: "/archive/library", title: "Personal archive", body: "Learn how stories, photographs, documents, and recordings would be kept apart from public research." },
  { href: "/archive/family", title: "Family and connections", body: "Understand how relationships and item-specific permissions would work without granting automatic access." },
  { href: "/archive/consent", title: "Consent and privacy", body: "Review the separate choices that would govern identity, archive, research, health information, media, and legacy." },
  { href: "/archive/legacy", title: "Digital legacy", body: "Explore optional memory preservation and the distinction between recorded material and generated representations." },
];

export default function ArchiveOverviewPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Human Archive · product preview</p>
      <h1 className="mt-3 text-4xl text-navy">A place for the parts of a life that deserve to be remembered.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">The Human Archive is being designed as a private, person-controlled space for life records, stories, and selected memories. Account creation, record storage, verification, and uploads are not available in this preview. No sample person or fictional life is shown.</p>
      <div className="mt-8 border border-gold/60 bg-[#f3ead4] p-5">
        <h2 className="text-lg text-navy">No personal record exists here</h2>
        <p className="mt-2 text-sm leading-relaxed">You are viewing the product design, not an account. Do not enter sensitive personal, family, identity, or health information into this preview.</p>
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {destinations.map((item) => <Link key={item.href} href={item.href} className="block border border-line p-5 transition-colors hover:border-navy"><h2 className="text-xl text-navy">{item.title}</h2><p className="mt-2 text-sm leading-relaxed">{item.body}</p><span className="mt-5 inline-block text-sm text-navy underline decoration-gold underline-offset-4">Explore this area</span></Link>)}
      </div>
      <p className="mt-10 max-w-3xl text-sm leading-relaxed text-slate">A provisional record would not require a government identity document to begin. Evidence would be described honestly, and a provisional record would never be presented as legally verified identity. A missing record would never mean that a person did not exist.</p>
    </main>
  );
}
