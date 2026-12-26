import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProgrammeNav, SubcategoryNav } from "@/components/programme-nav";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PROGRAMME_BY_SLUG } from "@/lib/programmes/taxonomy";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const programme = PROGRAMME_BY_SLUG[slug];
  return { title: programme?.label || "Programme" };
}

export default function ProgrammePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16"><p className="text-sm text-slate">Loading programme…</p></main>}>
      <ProgrammeContent params={params} />
    </Suspense>
  );
}

async function ProgrammeContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const programme = PROGRAMME_BY_SLUG[slug];
  if (!programme) notFound();
  const supabase = await createSupabaseServerClient();
  const { data } = supabase
    ? await supabase
        .from("perspective_contributions")
        .select("id,title,contribution_type,subcategory_key,public_display_name,body")
        .eq("visibility", "public")
        .eq("moderation_status", "published")
        .eq("programme_key", programme.key)
        .order("published_at", { ascending: false })
        .limit(8)
    : { data: [] };

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
      <ProgrammeNav current={programme} />
      <p className="mt-10 text-sm tracking-[0.14em] text-gold-deep">Programme</p>
      <h1 className="mt-3 text-4xl text-navy md:text-5xl">{programme.label}</h1>
      <p className="mt-6 max-w-3xl text-lg leading-relaxed">{programme.purpose}</p>
      <p className="mt-4 max-w-3xl leading-relaxed">{programme.contributionLead}</p>
      <SubcategoryNav programme={programme} />
      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <article className="border border-line p-5">
          <h2 className="text-xl text-navy">Editorial expectation</h2>
          <p className="mt-3 text-sm leading-relaxed">{programme.editorialNote}</p>
        </article>
        <article className="border border-line p-5">
          <h2 className="text-xl text-navy">Privacy expectation</h2>
          <p className="mt-3 text-sm leading-relaxed">{programme.privacyNote}</p>
        </article>
      </section>
      {programme.key === "human_life" ? (
        <p className="mt-6 border-l border-gold pl-4 text-sm leading-relaxed">
          Human Life contributions must say whether they describe a documented event, a verified record, an estimate, an official statistic,
          reported information or community knowledge. Archive records are not complete population statistics.
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={`/archive/contributions?programme=${programme.key}`} className="inline-flex min-h-12 items-center bg-navy px-5 text-sm text-ivory">
          Contribute to {programme.label}
        </Link>
        <Link href={`/perspectives?programme=${programme.key}`} className="inline-flex min-h-12 items-center border border-navy px-5 text-sm text-navy">
          Read published {programme.label} contributions
        </Link>
      </div>
      <section className="mt-12">
        <h2 className="text-2xl text-navy">Published in this programme</h2>
        {data?.length ? (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {data.map((item) => (
              <li key={item.id} className="py-4">
                <p className="text-xs uppercase tracking-wider text-gold-deep">{item.contribution_type}</p>
                <h3 className="mt-1 text-lg text-navy">
                  <Link href={`/perspectives/${item.id}`}>{item.title}</Link>
                </h3>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink">{item.body}</p>
                <p className="mt-1 text-xs text-slate">Shared by {item.public_display_name || "A ZAKYRON contributor"}</p>
                <Link href={`/perspectives/${item.id}#discussion-heading`} className="mt-3 inline-flex min-h-11 items-center text-sm text-navy underline decoration-gold underline-offset-4">
                  Read and join discussion
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-slate">No contributions in this programme have been approved for publication yet.</p>
        )}
      </section>
    </main>
  );
}
