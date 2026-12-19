import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CollectionComposer } from "@/components/collection-composer";
import { addThematicCollectionItem, removeThematicCollectionItem } from "@/lib/perspectives/proposal-actions";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Curated proposal collections" };

export default function CollectionsModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
      <Link href="/perspectives/moderation" className="text-sm text-navy underline">← Moderation workspace</Link>
      <p className="mt-8 text-xs uppercase tracking-wider text-gold-deep">Restricted workspace</p>
      <h1 className="mt-3 text-3xl text-navy">Curated collections</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate">Collections are editorial selections, not rankings. Access requires an out-of-band editor or moderator claim. This application does not provide role assignment.</p>
      <Suspense fallback={<p className="mt-8 text-sm text-slate">Loading collections…</p>}>
        <CollectionsWorkspace searchParams={searchParams}/>
      </Suspense>
    </main>
  );
}

async function CollectionsWorkspace({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const user = await currentUser();
  const allowed = user?.app_metadata?.zakyron_moderator === true || user?.app_metadata?.zakyron_editor === true;
  if (!user) redirect("/account/sign-in?next=/perspectives/moderation/collections");
  if (!allowed) redirect("/perspectives");

  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p className="mt-8">Collections are unavailable.</p>;

  const [{ data: collections, error: collectionError }, { data: proposals, error: proposalError }] = await Promise.all([
    supabase.from("perspective_thematic_collections").select("id,slug,title,description,topic,published,display_order").order("display_order", { ascending: true }),
    supabase.from("perspective_contributions").select("id,title,topic").eq("contribution_type", "proposal").eq("visibility", "public").eq("moderation_status", "published").order("published_at", { ascending: false }).limit(100),
  ]);
  const { data: items } = await supabase.from("perspective_thematic_collection_items").select("collection_id,contribution_id,display_order");
  const notice = params.saved === "item" ? "The proposal was added to the collection." : params.saved === "removed" ? "The proposal was removed from the collection." : null;
  const errorNotice = params.error === "not-saved" ? "The collection change could not be saved." : params.error === "invalid" ? "Choose a collection and a published proposal." : collectionError || proposalError ? "Collections could not be loaded." : null;

  return (
    <div className="mt-10 space-y-12">
      {notice ? <p role="status" className="border border-line p-4 text-sm text-navy">{notice}</p> : null}
      {errorNotice ? <p role="alert" className="border border-line p-4 text-sm text-navy">{errorNotice}</p> : null}
      <section>
        <h2 className="text-2xl text-navy">Create a collection</h2>
        <CollectionComposer/>
      </section>
      {(collections ?? []).map((collection) => {
        const memberIds = (items ?? []).filter((item) => item.collection_id === collection.id).map((item) => item.contribution_id);
        const members = (proposals ?? []).filter((proposal) => memberIds.includes(proposal.id));
        const available = (proposals ?? []).filter((proposal) => !memberIds.includes(proposal.id));
        return (
          <section key={collection.id} className="border-t border-line pt-8">
            <p className="text-xs uppercase tracking-wider text-gold-deep">{collection.topic} · {collection.published ? "Published" : "Unpublished"}</p>
            <h2 className="mt-2 text-2xl text-navy">{collection.title}</h2>
            <p className="mt-2 text-sm text-slate">{collection.description}</p>
            <CollectionComposer
              collectionId={collection.id}
              slug={collection.slug}
              title={collection.title}
              description={collection.description}
              topic={collection.topic}
              published={collection.published}
              displayOrder={collection.display_order}
            />
            <h3 className="mt-6 text-lg text-navy">Proposals in this collection</h3>
            {members.length ? (
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {members.map((proposal) => (
                  <li key={proposal.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span className="text-sm text-navy">{proposal.title}</span>
                    <form action={removeThematicCollectionItem}>
                      <input type="hidden" name="collectionId" value={collection.id}/>
                      <input type="hidden" name="contributionId" value={proposal.id}/>
                      <button className="border border-line px-3 py-2 text-xs">Remove</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm text-slate">No published proposals are in this collection yet.</p>}
            {available.length ? (
              <form action={addThematicCollectionItem} className="mt-4 flex flex-wrap items-end gap-3">
                <input type="hidden" name="collectionId" value={collection.id}/>
                <label className="min-w-64 flex-1 text-sm text-navy">Add a published proposal
                  <select name="contributionId" className="mt-2 min-h-11 w-full border border-line bg-white px-3">
                    {available.map((proposal) => <option key={proposal.id} value={proposal.id}>{proposal.title}</option>)}
                  </select>
                </label>
                <button className="min-h-11 bg-navy px-4 text-sm text-ivory">Add to collection</button>
              </form>
            ) : <p className="mt-3 text-sm text-slate">No additional published proposals are available to add.</p>}
          </section>
        );
      })}
      {!collectionError && !collections?.length ? <p className="text-sm text-slate">No collections have been created yet.</p> : null}
    </div>
  );
}
