import type { Metadata } from "next";
import Link from "next/link";
import { ProgrammeNav } from "@/components/programme-nav";
import { PROGRAMMES, programmePath } from "@/lib/programmes/taxonomy";

export const metadata: Metadata = {
  title: "Programmes",
  description: "The seven ZAKYRON programme pillars and the contribution paths that support them.",
};

export default function ProgrammesPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">Shared institutional work</p>
      <h1 className="mt-3 max-w-4xl text-4xl text-navy md:text-5xl">Seven programmes. One contribution system.</h1>
      <p className="mt-6 max-w-3xl text-lg leading-relaxed">
        ZAKYRON’s programmes share identity, privacy, human authorship and editorial review. They are not seven separate applications,
        and none of these pages claims that a research service, archive release or verification process is fully operational.
      </p>
      <ProgrammeNav />
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {PROGRAMMES.map((programme) => (
          <article key={programme.key} className="border border-line bg-white p-6">
            <p className="text-xs uppercase tracking-wider text-gold-deep">{programme.subcategories.length} areas</p>
            <h2 className="mt-3 text-2xl text-navy">
              <Link href={programmePath(programme)}>{programme.label}</Link>
            </h2>
            <p className="mt-3 text-sm leading-relaxed">{programme.purpose}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
