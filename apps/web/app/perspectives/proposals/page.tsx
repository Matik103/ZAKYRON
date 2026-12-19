import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Proposals",
  description: "Explore structured, contributor-submitted proposals and curated themes.",
};

type Search = { topic?: string; collection?: string };

export default function ProposalsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-16">
      <Link href="/perspectives" className="text-sm text-navy underline decoration-gold underline-offset-4">← Human Perspectives</Link>
      <p className="mt-10 text-sm tracking-[0.14em] text-gold-deep">From perspective to possibility</p>
      <h1 className="mt-3 max-w-4xl text-4xl text-navy md:text-5xl">Proposals</h1>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-slate">Explore contributor-submitted approaches to challenges that affect human life. Proposals are works in development, not institutional endorsements or statements of consensus.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/archive/contributions/proposal" className="inline-flex min-h-12 items-center bg-navy px-5 text-sm text-ivory">Develop a proposal</Link>
        <Link href="/archive/contributions" className="inline-flex min-h-12 items-center border border-navy px-5 text-sm text-navy">My Contributions</Link>
      </div>
      <Suspense fallback={<p className="mt-12 text-sm text-slate">Loading proposals…</p>}>
        <ProposalDirectory searchParams={searchParams}/>
      </Suspense>
    </main>
  );
}

async function ProposalDirectory({ searchParams }: { searchParams: Promise<Search> }) {
  const { topic, collection } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <Notice title="Proposal directory unavailable" body="The proposal service could not be reached. Please try again shortly."/>;
  const { data: collections, error: collectionError } = await supabase
    .from("perspective_thematic_collections")
    .select("id,slug,title,description,topic")
    .eq("published", true)
    .order("display_order", { ascending: true })
    .limit(12);

  const { data: details, error } = await supabase
    .from("perspective_proposal_details")
    .select("contribution_id,lifecycle_status,problem,proposed_approach,intended_beneficiaries,tradeoffs_and_risks")
    .order("updated_at", { ascending: false })
    .limit(60);

  if (error) {
    return <section className="mt-14"><Notice title="Proposals are being prepared" body="The structured proposal service is not available yet. Private drafts remain in their owners’ accounts and are not shown here."/></section>;
  }

  const selectedCollection = collection ? (collections ?? []).find((item) => item.slug === collection) : null;\n  let collectionIds: string[] | null = null;\n  if (collection && selectedCollection) {\n    const { data: items } = await supabase.from("perspective_thematic_collection_items").select("contribution_id").eq("collection_id", selectedCollection.id);\n    collectionIds = (items ?? []).map((item) => item.contribution_id);\n  }\n  const ids = (details ?? []).map((item) => item.contribution_id);
  const { data: contributions, error: contributionError } = ids.length
    ? await supabase.from("perspective_contributions")
        .select("id,title,topic,public_display_name,published_at")
        .in("id", ids)
        .eq("contribution_type", "proposal")
        .eq("visibility", "public")
        .eq("moderation_status", "published")
    : { data: [], error: null };

  const visible = (contributions ?? []).filter((item) => (!topic || item.topic === topic) && (!collection || (collectionIds?.includes(item.id) ?? false)));
  const byId = new Map((details ?? []).map((item) => [item.contribution_id, item]));

  return (
    <>
      <section className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs uppercase tracking-wider text-gold-deep">Editorial themes</p><h2 className="mt-2 text-2xl text-navy">Curated collections</h2></div>
          <Link href="/perspectives" className="text-sm text-navy underline">All perspectives</Link>
        </div>
        {collectionError ? <p className="mt-4 text-sm text-slate">Curated collections are temporarily unavailable.</p> : null}
        {!collectionError && collections?.length ? <div className="mt-5 grid gap-4 md:grid-cols-3">{collections.map((collection) => (
          <article key={collection.id} className="border border-line bg-white p-5">
            <p className="text-xs uppercase tracking-wider text-gold-deep">{collection.topic}</p>
            <h3 className="mt-2 text-lg text-navy">{collection.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate">{collection.description}</p>
            <Link href={"/perspectives/proposals?collection=" + encodeURIComponent(collection.slug)} className="mt-4 inline-block text-sm text-navy underline">Explore this theme</Link>
          </article>
        ))}</div> : null}
        {!collectionError && !collections?.length ? <p className="mt-4 text-sm text-slate">Curated collections will appear here when editors have prepared them.</p> : null}
      </section>
      <section className="mt-14">
        <p className="text-xs uppercase tracking-wider text-gold-deep">Public proposals</p>
        <h2 className="mt-2 text-2xl text-navy">Under consideration</h2>
        {contributionError ? <Notice title="Proposals could not be loaded" body="Please try again shortly."/> : null}
        {!contributionError && visible.length ? <div className="mt-5 grid gap-5 md:grid-cols-2">{visible.map((item) => {
          const detail = byId.get(item.id);
          return <article key={item.id} className="border border-line bg-white p-6">
            <p className="text-xs uppercase tracking-wider text-gold-deep">{item.topic} · {String(detail?.lifecycle_status ?? "exploring").replaceAll("_", " ")}</p>
            <h3 className="mt-3 text-xl text-navy"><Link href={"/perspectives/proposals/" + item.id} className="underline decoration-gold underline-offset-4">{item.title}</Link></h3>
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate">{detail?.problem}</p>
            <p className="mt-5 text-xs text-slate">Submitted by {item.public_display_name || "A ZAKYRON contributor"}</p>
          </article>;
        })}</div> : null}
        {!contributionError && !visible.length ? <div className="mt-5 border border-line p-7"><p className="text-navy">No public proposals yet.</p><p className="mt-2 text-sm text-slate">Approved proposals will appear here. A private or pending proposal is never included in this directory.</p></div> : null}
      </section>
      <p className="mt-12 border-t border-line pt-5 text-xs leading-relaxed text-slate">Proposal lifecycle labels describe the contributor’s current stage. They do not indicate validation, effectiveness, public agreement, or endorsement by ZAKYRON.</p>
    </>
  );
}

function Notice({ title, body }: { title: string; body: string }) {
  return <div className="mt-6 border border-line p-6"><p className="text-navy">{title}</p><p className="mt-2 text-sm text-slate">{body}</p></div>;
}
