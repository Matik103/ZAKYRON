import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProgrammeNav, SubcategoryNav } from "@/components/programme-nav";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PROGRAMME_BY_SLUG } from "@/lib/programmes/taxonomy";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; subcategory: string }> }): Promise<Metadata> {
  const { slug, subcategory } = await params;
  const programme = PROGRAMME_BY_SLUG[slug];
  const area = programme?.subcategories.find((item) => item.key === subcategory);
  return { title: area ? `${area.label} · ${programme.label}` : "Programme area" };
}

export default function ProgrammeSubcategoryPage({ params }: { params: Promise<{ slug: string; subcategory: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16"><p className="text-sm text-slate">Loading programme area…</p></main>}>
      <SubcategoryContent params={params} />
    </Suspense>
  );
}

async function SubcategoryContent({ params }: { params: Promise<{ slug: string; subcategory: string }> }) {
  const { slug, subcategory } = await params;
  const programme = PROGRAMME_BY_SLUG[slug];
  const area = programme?.subcategories.find((item) => item.key === subcategory);
  if (!programme || !area) notFound();
  const supabase = await createSupabaseServerClient();
  const { data } = supabase
    ? await supabase
        .from("perspective_contributions")
        .select("id,title,contribution_type,public_display_name,body")
        .eq("visibility", "public")
        .eq("moderation_status", "published")
        .eq("programme_key", programme.key)
        .eq("subcategory_key", area.key)
        .order("published_at", { ascending: false })
        .limit(12)
    : { data: [] };

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
      <ProgrammeNav current={programme} />
      <SubcategoryNav programme={programme} current={area.key} />
      <p className="mt-10 text-sm tracking-[0.14em] text-gold-deep">{programme.label}</p>
      <h1 className="mt-3 text-4xl text-navy">{area.label}</h1>
      <p className="mt-5 max-w-3xl leading-relaxed">{programme.purpose}</p>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed">{programme.editorialNote}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={`/archive/contributions?programme=${programme.key}`} className="inline-flex min-h-12 items-center bg-navy px-5 text-sm text-ivory">
          Contribute in this area
        </Link>
        <Link href={`/perspectives?programme=${programme.key}&subcategory=${area.key}`} className="inline-flex min-h-12 items-center border border-navy px-5 text-sm text-navy">
          Search published work
        </Link>
      </div>
      <section className="mt-12">
        <h2 className="text-2xl text-navy">Published contributions</h2>
        {data?.length ? (
          <div className="mt-6 grid gap-5">
            {data.map((item) => (
              <article key={item.id} className="border border-line bg-white p-6">
                <p className="text-xs uppercase tracking-wider text-gold-deep">{item.contribution_type}</p>
                <h3 className="mt-2 text-xl text-navy">
                  <Link href={`/perspectives?programme=${programme.key}&subcategory=${area.key}`}>{item.title}</Link>
                </h3>
                <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed">{item.body}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate">No contributions in this area have been approved for publication yet.</p>
        )}
      </section>
    </main>
  );
}
