import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ProgrammeNav, SubcategoryNav } from "@/components/programme-nav";
import { PublishedPerspectiveMediaList } from "@/components/published-perspective-media";
import { loadPublishedPerspectiveMedia } from "@/lib/perspectives/published-media";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PROGRAMME_BY_SLUG, programmePath, resolveSubcategory } from "@/lib/programmes/taxonomy";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; subcategory: string }> }): Promise<Metadata> {
  const { slug, subcategory } = await params;
  const programme = PROGRAMME_BY_SLUG[slug];
  const area = programme ? resolveSubcategory(programme, subcategory) : undefined;
  return { title: area ? `${area.label} · ${programme?.label}` : "Programme area" };
}

export default function ProgrammeSubcategoryPage({ params }: { params: Promise<{ slug: string; subcategory: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 sm:py-16"><p className="text-sm text-slate">Loading programme area…</p></main>}>
      <SubcategoryContent params={params} />
    </Suspense>
  );
}

async function SubcategoryContent({ params }: { params: Promise<{ slug: string; subcategory: string }> }) {
  const { slug, subcategory } = await params;
  const programme = PROGRAMME_BY_SLUG[slug];
  const area = programme ? resolveSubcategory(programme, subcategory) : undefined;
  if (!programme || !area) notFound();
  if (subcategory !== area.key) redirect(programmePath(programme, area.key));

  const supabase = await createSupabaseServerClient();
  const { data } = supabase
    ? await supabase
        .from("perspective_contributions")
        .select("id,title,contribution_type,public_display_name,body,topic,published_at")
        .eq("visibility", "public")
        .eq("moderation_status", "published")
        .eq("programme_key", programme.key)
        .eq("subcategory_key", area.key)
        .order("published_at", { ascending: false })
        .limit(12)
    : { data: [] };
  const mediaByContribution = await loadPublishedPerspectiveMedia((data ?? []).map((item) => item.id));

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-16">
      <ProgrammeNav current={programme} />
      <SubcategoryNav programme={programme} current={area.key} />
      <p className="mt-10 text-sm tracking-[0.14em] text-gold-deep">{programme.label}</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">{area.label}</h1>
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
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate">
          Open a published item to read it in full and join its moderated discussion. Responses are reviewed before they appear.
        </p>
        {data?.length ? (
          <div className="mt-6 grid gap-5">
            {data.map((item) => {
              const publishedDate = item.published_at
                ? new Intl.DateTimeFormat("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(item.published_at))
                : null;
              return (
                <article key={item.id} className="overflow-hidden rounded-sm border border-line bg-white">
                  <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_16rem]">
                    <div className="min-w-0 p-5 sm:p-6">
                      <p className="text-xs uppercase tracking-wider text-gold-deep">{item.contribution_type}</p>
                      <h3 className="mt-2 text-xl text-navy sm:text-2xl">
                        <Link href={`/perspectives/${item.id}`} className="decoration-gold underline-offset-4 hover:underline">
                          {item.title}
                        </Link>
                      </h3>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                        {item.body.length > 420 ? `${item.body.slice(0, 420).trimEnd()}…` : item.body}
                      </p>
                      <PublishedPerspectiveMediaList items={(mediaByContribution.get(item.id) ?? []).slice(0, 2)} compact />
                      <p className="mt-4 text-xs text-slate">
                        {item.public_display_name || "A ZAKYRON contributor"}
                        {publishedDate ? ` · ${publishedDate}` : ""}
                        {item.topic ? ` · ${item.topic}` : ""}
                      </p>
                    </div>
                    <aside className="flex flex-col justify-between gap-4 border-t border-line bg-[#fbfaf7] p-5 lg:border-l lg:border-t-0">
                      <div className="space-y-2 text-xs leading-relaxed text-slate">
                        <p>Human-reviewed before publication</p>
                        <p>Comments require a ZAKYRON account</p>
                        <p>No likes, ranking or popularity scores</p>
                      </div>
                      <Link href={`/perspectives/${item.id}#discussion-heading`} className="inline-flex min-h-11 items-center justify-center border border-navy px-4 text-sm font-medium text-navy">
                        Read and join discussion
                      </Link>
                    </aside>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate">No contributions in this area have been approved for publication yet.</p>
        )}
      </section>
    </main>
  );
}
