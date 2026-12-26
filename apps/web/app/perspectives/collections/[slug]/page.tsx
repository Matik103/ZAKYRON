import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { programmeFor } from "@/lib/programmes/taxonomy";

export const metadata: Metadata = {
  title: "Thematic collection",
  description: "A staff-curated selection of published Human Perspectives.",
};

export default async function CollectionDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: collection, error } = await supabase
    .from("perspective_thematic_collections")
    .select("id,slug,title,description,topic")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error || !collection) notFound();

  const { data: items } = await supabase
    .from("perspective_thematic_collection_items")
    .select("contribution_id,display_order")
    .eq("collection_id", collection.id)
    .order("display_order", { ascending: true });

  const ids = (items ?? []).map((item) => item.contribution_id);
  const { data: contributions } = ids.length
    ? await supabase
        .from("perspective_contributions")
        .select("id,contribution_type,title,body,topic,programme_key,public_display_name,published_at")
        .in("id", ids)
        .eq("visibility", "public")
        .eq("moderation_status", "published")
    : { data: [] };

  const byId = new Map((contributions ?? []).map((item) => [item.id, item]));
  const ordered = ids.map((id) => byId.get(id)).filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-16">
      <Link href="/perspectives/collections" className="text-sm text-navy underline decoration-gold underline-offset-4">← Thematic collections</Link>
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.14em] text-gold-deep">{collection.topic}</p>
      <h1 className="mt-3 max-w-3xl break-words text-4xl text-navy">{collection.title}</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink">{collection.description}</p>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate">
        Staff selected these published contributions for this theme. Inclusion is not endorsement, ranking or a finding of consensus.
      </p>

      {ordered.length ? (
        <ol className="mt-10 grid gap-5">
          {ordered.map((item) => (
            <li key={item.id} className="min-w-0 rounded-sm border border-line bg-white p-5 sm:p-6">
              <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">
                {programmeFor(item.programme_key)?.label || "Human Perspectives"} · {item.contribution_type}
              </p>
              <h2 className="mt-3 break-words text-2xl text-navy">
                <Link href={`/perspectives/${item.id}`} className="hover:underline decoration-gold underline-offset-4">{item.title}</Link>
              </h2>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-ink">
                {item.body.length > 360 ? `${item.body.slice(0, 360).trimEnd()}…` : item.body}
              </p>
              <p className="mt-4 text-xs text-slate">{item.public_display_name || "A ZAKYRON contributor"} · {item.topic}</p>
              {item.contribution_type === "proposal" ? (
                <p className="mt-2 text-xs text-slate">Contributor-submitted proposal · not a ZAKYRON endorsement</p>
              ) : null}
              <Link href={`/perspectives/${item.id}`} className="mt-5 inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">
                Read the full contribution
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-8 border border-line bg-[#fbfaf7] p-5 text-sm text-slate">
          This published collection currently has no publicly available contributions.
        </p>
      )}
    </main>
  );
}
