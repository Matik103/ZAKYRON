import type { Metadata } from "next";
import Link from "next/link";
import { isMissingRelation } from "@/lib/perspectives/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Thematic collections",
  description: "Staff-curated Human Perspectives collections. Membership is editorial, not ranked or automatic.",
};

export default async function CollectionsIndexPage() {
  const supabase = await createSupabaseServerClient();
  const result = supabase
    ? await supabase
        .from("perspective_thematic_collections")
        .select("id,slug,title,description,topic,display_order")
        .eq("published", true)
        .order("display_order", { ascending: true })
        .order("title", { ascending: true })
    : { data: [], error: { message: "unavailable" } };

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-16">
      <Link href="/perspectives" className="text-sm text-navy underline decoration-gold underline-offset-4">← Human Perspectives</Link>
      <p className="mt-8 text-sm tracking-[0.14em] text-gold-deep">Editorial selections</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">Thematic collections</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink">
        These collections are assembled by ZAKYRON staff. They are not rankings, popularity lists or claims of consensus.
        Each item remains a contributor-submitted perspective or proposal.
      </p>

      {result.error && !isMissingRelation(result.error) ? (
        <p role="alert" className="mt-8 border border-line bg-[#fbfaf7] p-5 text-sm text-slate">
          Collections could not be loaded right now.
        </p>
      ) : result.data?.length ? (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2">
          {result.data.map((collection) => (
            <li key={collection.id} className="min-w-0 rounded-sm border border-line bg-white p-5 sm:p-6">
              <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">{collection.topic}</p>
              <h2 className="mt-3 break-words text-2xl text-navy">
                <Link href={`/perspectives/collections/${collection.slug}`} className="hover:underline decoration-gold underline-offset-4">
                  {collection.title}
                </Link>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate">{collection.description}</p>
              <Link href={`/perspectives/collections/${collection.slug}`} className="mt-5 inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">
                Read this collection
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 border border-line bg-[#fbfaf7] p-5 text-sm text-slate">
          No thematic collections have been published yet.
        </p>
      )}
    </main>
  );
}
