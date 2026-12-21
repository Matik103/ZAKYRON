import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProgrammeNav } from "@/components/programme-nav";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PAGE_SIZE, searchQuery } from "@/lib/perspectives/input";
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

export default function PerspectivesPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">A shared human conversation</p>
      <h1 className="mt-3 max-w-4xl text-4xl text-navy md:text-5xl">Human Perspectives</h1>
      <p className="mt-6 max-w-3xl text-lg leading-relaxed">
        A place to share experiences, ask meaningful questions and develop ideas about the world we share. Different perspectives belong here.
        Every public contribution is reviewed. Only published, human-authored work appears in this list.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/archive/contributions" className="inline-flex min-h-12 items-center bg-navy px-5 text-sm text-ivory">
          Share a perspective
        </Link>
        <Link href="/programmes" className="inline-flex min-h-12 items-center border border-navy px-5 text-sm text-navy">
          Explore the programmes
        </Link>
      </div>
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
  const subcategory = programme && params.subcategory && programmeFor(programme)?.subcategories.some((item) => item.key === params.subcategory)
    ? params.subcategory
    : undefined;
  const type = ["reflection", "question", "idea", "proposal"].includes(params.type || "") ? params.type : undefined;
  const sort = params.sort === "oldest" ? "oldest" : "newest";
  const page = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const supabase = await createSupabaseServerClient();
  let query = supabase
    ? supabase
        .from("perspective_contributions")
        .select("id,contribution_type,title,body,topic,programme_key,subcategory_key,public_display_name,published_at", { count: "exact" })
        .eq("visibility", "public")
        .eq("moderation_status", "published")
    : null;
  if (query && programme) query = query.eq("programme_key", programme);
  if (query && subcategory) query = query.eq("subcategory_key", subcategory);
  if (query && type) query = query.eq("contribution_type", type);
  if (query && q) query = query.or(`title.ilike.%${q}%,body.ilike.%${q}%`);
  const { data, count } = query
    ? await query.order("published_at", { ascending: sort === "oldest" }).range(from, from + PAGE_SIZE - 1)
    : { data: [], count: 0 };
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className="mt-12">
      <h2 className="text-2xl text-navy">Published contributions</h2>
      <form className="mt-6 grid gap-3 border border-line p-4 md:grid-cols-2 lg:grid-cols-5" method="get">
        <label className="text-sm text-navy lg:col-span-2">
          Search
          <input name="q" defaultValue={q} maxLength={80} className="mt-2 min-h-12 w-full border border-line bg-white px-3" />
        </label>
        <label className="text-sm text-navy">
          Programme
          <select name="programme" defaultValue={programme || ""} className="mt-2 min-h-12 w-full border border-line bg-white px-3">
            <option value="">All programmes</option>
            {PROGRAMMES.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-navy">
          Type
          <select name="type" defaultValue={type || ""} className="mt-2 min-h-12 w-full border border-line bg-white px-3">
            <option value="">All types</option>
            <option value="reflection">Reflection</option>
            <option value="question">Question</option>
            <option value="idea">Idea</option>
            <option value="proposal">Proposal</option>
          </select>
        </label>
        <label className="text-sm text-navy">
          Sort
          <select name="sort" defaultValue={sort} className="mt-2 min-h-12 w-full border border-line bg-white px-3">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        {subcategory ? <input type="hidden" name="subcategory" value={subcategory} /> : null}
        <button type="submit" className="min-h-12 bg-navy px-4 text-sm text-ivory md:col-span-2 lg:col-span-5">
          Apply filters
        </button>
      </form>
      {data?.length ? (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {data.map((item) => (
            <article key={item.id} className="border border-line bg-white p-6">
              <p className="text-xs uppercase tracking-wider text-gold-deep">
                {item.contribution_type} · {item.topic}
                {item.programme_key ? ` · ${programmeFor(item.programme_key)?.label}` : ""}
                {subcategoryLabel(item.programme_key, item.subcategory_key) ? ` · ${subcategoryLabel(item.programme_key, item.subcategory_key)}` : ""}
              </p>
              <h3 className="mt-3 text-xl text-navy">
                <Link href={`/perspectives/${item.id}`}>{item.title}</Link>
              </h3>
              <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed">{item.body}</p>
              <p className="mt-5 text-xs text-slate">Shared by {item.public_display_name || "A ZAKYRON contributor"}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-6 border border-line p-8">
          <p className="text-navy">No published contributions match this view.</p>
          <p className="mt-2 text-sm text-slate">The conversation only includes work that a person has reviewed and approved.</p>
        </div>
      )}
      {pages > 1 ? (
        <nav aria-label="Pagination" className="mt-8 flex flex-wrap gap-3">
          {page > 1 ? (
            <Link href={pageHref(params, page - 1)} className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">
              Previous
            </Link>
          ) : null}
          <p className="inline-flex min-h-11 items-center text-sm text-slate">
            Page {page} of {pages}
          </p>
          {page < pages ? (
            <Link href={pageHref(params, page + 1)} className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}

function pageHref(params: Search, page: number) {
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.programme) query.set("programme", params.programme);
  if (params.subcategory) query.set("subcategory", params.subcategory);
  if (params.type) query.set("type", params.type);
  if (params.sort) query.set("sort", params.sort);
  query.set("page", String(page));
  return `/perspectives?${query.toString()}`;
}
