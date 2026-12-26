import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProgrammeNav } from "@/components/programme-nav";
import { PublishedPerspectiveMediaList } from "@/components/published-perspective-media";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PAGE_SIZE, searchQuery } from "@/lib/perspectives/input";
import { loadPublishedPerspectiveMedia } from "@/lib/perspectives/published-media";
import { PROGRAMMES, programmeFor, subcategoryLabel } from "@/lib/programmes/taxonomy";

export const metadata: Metadata = {
  title: "Human Perspectives",
  description: "A public space for considered human experiences, questions, ideas and proposals.",
};

type Search = {
  q?: string;
  programme?: string;
  subcategory?: string;
  type?: string;
  sort?: string;
  page?: string;
};

const contributionTypes = [
  { value: "reflection", label: "Reflection" },
  { value: "question", label: "Question" },
  { value: "idea", label: "Idea" },
  { value: "proposal", label: "Proposal" },
];

export default function PerspectivesPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-16">
      <header className="border-b border-line pb-10">
        <p className="text-sm tracking-[0.14em] text-gold-deep">A shared human conversation</p>
        <h1 className="mt-3 max-w-4xl text-4xl text-navy md:text-5xl">Human Perspectives</h1>
        <p className="mt-6 max-w-3xl text-lg leading-relaxed text-ink">
          A place to share experiences, ask meaningful questions and develop ideas about the world we share.
          Read a perspective, add a considered response or reply once to another response. Every public
          contribution is reviewed before publication. This is a space for thoughtful participation,
          not popularity, followers or endless feeds.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/archive/contributions" className="inline-flex min-h-12 items-center bg-navy px-5 text-sm font-medium text-ivory transition hover:bg-teal">
            Share a perspective
          </Link>
          <Link href="/perspectives/collections" className="inline-flex min-h-12 items-center border border-navy px-5 text-sm font-medium text-navy transition hover:bg-[#f5f1e8]">
            Thematic collections
          </Link>
          <Link href="/programmes" className="inline-flex min-h-12 items-center border border-navy px-5 text-sm font-medium text-navy transition hover:bg-[#f5f1e8]">
            Explore the programmes
          </Link>
        </div>
      </header>
      <ProgrammeNav />
      <Suspense fallback={<p className="mt-10 text-sm text-slate">Loading published perspectives…</p>}>
        <PublishedPerspectives searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function PublishedPerspectives({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const q = searchQuery(params.q);
  const programme = programmeFor(params.programme || "")?.key;
  const selectedProgramme = programmeFor(programme || "");
  const subcategory = programme && params.subcategory && selectedProgramme?.subcategories.some((item) => item.key === params.subcategory)
    ? params.subcategory
    : undefined;
  const type = contributionTypes.some((item) => item.value === params.type) ? params.type : undefined;
  const sort = params.sort === "oldest" ? "oldest" : "newest";
  const requestedPage = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);
  const supabase = await createSupabaseServerClient();

  let baseQuery = supabase
    ? supabase
        .from("perspective_contributions")
        .select("id,contribution_type,title,body,topic,programme_key,subcategory_key,public_display_name,published_at", { count: "exact" })
        .eq("visibility", "public")
        .eq("moderation_status", "published")
    : null;
  if (baseQuery && programme) baseQuery = baseQuery.eq("programme_key", programme);
  if (baseQuery && subcategory) baseQuery = baseQuery.eq("subcategory_key", subcategory);
  if (baseQuery && type) baseQuery = baseQuery.eq("contribution_type", type);
  if (baseQuery && q) baseQuery = baseQuery.or(`title.ilike.%${q}%,body.ilike.%${q}%`);

  const countResult = baseQuery ? await baseQuery : { count: 0, error: null };
  const total = countResult.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pages);
  const from = (page - 1) * PAGE_SIZE;

  let resultsQuery = supabase
    ? supabase
        .from("perspective_contributions")
        .select("id,contribution_type,title,body,topic,programme_key,subcategory_key,public_display_name,published_at")
        .eq("visibility", "public")
        .eq("moderation_status", "published")
    : null;
  if (resultsQuery && programme) resultsQuery = resultsQuery.eq("programme_key", programme);
  if (resultsQuery && subcategory) resultsQuery = resultsQuery.eq("subcategory_key", subcategory);
  if (resultsQuery && type) resultsQuery = resultsQuery.eq("contribution_type", type);
  if (resultsQuery && q) resultsQuery = resultsQuery.or(`title.ilike.%${q}%,body.ilike.%${q}%`);
  const result = resultsQuery
    ? await resultsQuery.order("published_at", { ascending: sort === "oldest" }).range(from, from + PAGE_SIZE - 1)
    : { data: [], error: null };
  const data = result.data;
  const queryFailed = Boolean(countResult.error || result.error);
  const mediaByContribution = await loadPublishedPerspectiveMedia((data ?? []).map((item) => item.id));

  return (
    <section className="mt-12" aria-labelledby="published-perspectives-heading">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-deep">The public collection</p>
          <h2 id="published-perspectives-heading" className="mt-2 text-2xl text-navy">Published perspectives</h2>
        </div>
        <p className="text-sm text-slate" aria-live="polite">
          {total.toLocaleString()} {total === 1 ? "contribution" : "contributions"}
        </p>
      </div>

      <form className="mt-6 rounded-sm border border-line bg-[#fbfaf7] p-4 sm:p-5" method="get" role="search" aria-label="Filter published perspectives">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-medium text-navy lg:col-span-2">
            Search contributions
            <input name="q" type="search" defaultValue={q} maxLength={80} placeholder="Search titles and writing" className="mt-2 min-h-12 w-full rounded-sm border border-line bg-white px-3 font-normal text-ink focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15" />
          </label>
          <label className="text-sm font-medium text-navy">
            Programme
            <select name="programme" defaultValue={programme || ""} className="mt-2 min-h-12 w-full rounded-sm border border-line bg-white px-3 font-normal text-ink focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15">
              <option value="">All programmes</option>
              {PROGRAMMES.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-navy">
            Contribution type
            <select name="type" defaultValue={type || ""} className="mt-2 min-h-12 w-full rounded-sm border border-line bg-white px-3 font-normal text-ink focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15">
              <option value="">All types</option>
              {contributionTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-navy">
            Specific area
            <select name="subcategory" defaultValue={subcategory || ""} disabled={!selectedProgramme} className="mt-2 min-h-12 w-full rounded-sm border border-line bg-white px-3 font-normal text-ink disabled:bg-[#f1f0ed] disabled:text-slate focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15">
              <option value="">All areas</option>
              {selectedProgramme?.subcategories.map((area) => <option key={area.key} value={area.key}>{area.label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-navy">
            Order
            <select name="sort" defaultValue={sort} className="mt-2 min-h-12 w-full rounded-sm border border-line bg-white px-3 font-normal text-ink focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15">
              <option value="newest">Recently published</option>
              <option value="oldest">Earlier publications</option>
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button type="submit" className="inline-flex min-h-11 items-center bg-navy px-5 text-sm font-medium text-ivory transition hover:bg-teal">Apply filters</button>
          <Link href="/perspectives" className="text-sm text-navy underline decoration-gold underline-offset-4">Clear filters</Link>
        </div>
      </form>

      {queryFailed ? (
        <div className="mt-7 border border-line bg-[#fbfaf7] p-7" role="alert">
          <p className="text-lg text-navy">The public collection is temporarily unavailable.</p>
          <p className="mt-2 text-sm leading-relaxed text-slate">Please try again shortly. Your filters have not been lost.</p>
        </div>
      ) : data?.length ? (
        <>
          <div className="mt-7 divide-y divide-line border-y border-line">
            {data.map((item) => {
              const programmeLabel = programmeFor(item.programme_key)?.label;
              const areaLabel = subcategoryLabel(item.programme_key, item.subcategory_key);
              const publishedDate = item.published_at
                ? new Intl.DateTimeFormat("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(item.published_at))
                : null;
              return (
                <article key={item.id} className="overflow-hidden rounded-sm border border-line bg-white p-5 transition-colors hover:border-gold/80 sm:p-7">
                  <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_12rem] lg:gap-8">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-gold-deep">
                        <span>{programmeLabel || "Human Perspectives"}</span>
                        {areaLabel ? <span aria-hidden="true">· {areaLabel}</span> : null}
                        <span className="border border-line px-2 py-1 text-[10px] tracking-[0.08em] text-slate">{item.contribution_type}</span>
                      </div>
                      <h3 className="mt-3 text-xl leading-snug text-navy sm:text-2xl">
                        <Link href={`/perspectives/${item.id}`} className="decoration-gold underline-offset-4 hover:underline focus-visible:underline">
                          {item.title}
                        </Link>
                      </h3>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-ink [overflow-wrap:anywhere]">
                        {item.body.length > 520 ? `${item.body.slice(0, 520).trimEnd()}…` : item.body}
                      </p>
                      <PublishedPerspectiveMediaList items={(mediaByContribution.get(item.id) ?? []).slice(0, 2)} compact />
                      {(mediaByContribution.get(item.id)?.length ?? 0) > 2 ? (
                        <p className="mt-2 text-xs text-slate">+ {(mediaByContribution.get(item.id)?.length ?? 0) - 2} more attachments on the full perspective</p>
                      ) : null}
                      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate">
                        <span>{item.public_display_name || "A ZAKYRON contributor"}</span>
                        {publishedDate ? <><span aria-hidden="true">·</span><time dateTime={item.published_at}>{publishedDate}</time></> : null}
                        <span aria-hidden="true">·</span>
                        <span>{item.topic}</span>
                      </div>
                      <Link href={`/perspectives/${item.id}`} className="mt-5 inline-flex min-h-11 items-center gap-2 border border-navy px-4 text-sm font-medium text-navy transition hover:bg-navy hover:text-ivory">
                        Read perspective and join discussion
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                    <aside className="flex flex-row flex-wrap items-start gap-2 border-t border-line pt-4 lg:flex-col lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                      <span className="text-xs font-medium text-slate">Public contribution</span>
                      <span className="text-xs leading-relaxed text-slate">Human-reviewed before publication</span>
                      <span className="text-xs leading-relaxed text-slate">Comments require a ZAKYRON account</span>
                    </aside>
                  </div>
                </article>
              );
            })}
          </div>
          {pages > 1 ? (
            <nav aria-label="Published perspectives pages" className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate">Page {page} of {pages}</p>
              <div className="flex gap-2">
                {page > 1 ? <Link href={pageHref(params, page - 1)} rel="prev" className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy hover:bg-[#f5f1e8]">Previous</Link> : null}
                {page < pages ? <Link href={pageHref(params, page + 1)} rel="next" className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy hover:bg-[#f5f1e8]">Next</Link> : null}
              </div>
            </nav>
          ) : null}
        </>
      ) : (
        <div className="mt-7 border border-line bg-[#fbfaf7] p-7 sm:p-9">
          <p className="text-lg text-navy">No published contributions match this view.</p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">
            Try another programme or search term. Only contributions that have completed human editorial review appear in this public collection.
          </p>
          <Link href="/perspectives" className="mt-5 inline-flex text-sm font-medium text-navy underline decoration-gold underline-offset-4">View all published perspectives</Link>
        </div>
      )}
    </section>
  );
}

function pageHref(params: Search, page: number) {
  const query = new URLSearchParams();
  if (params.q) query.set("q", searchQuery(params.q));
  if (params.programme) query.set("programme", params.programme);
  if (params.subcategory) query.set("subcategory", params.subcategory);
  if (params.type) query.set("type", params.type);
  if (params.sort) query.set("sort", params.sort);
  query.set("page", String(page));
  return `/perspectives?${query.toString()}`;
}
