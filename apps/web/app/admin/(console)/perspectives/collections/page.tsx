import type { Metadata } from "next";
import Link from "next/link";
import { AdminPage } from "@/components/admin/admin-page";
import {
  addThematicCollectionItem,
  createThematicCollection,
  removeThematicCollectionItem,
  setThematicCollectionPublished,
  updateThematicCollection,
} from "@/lib/perspectives/collections";
import { CONTRIBUTION_TOPICS } from "@/lib/perspectives/input";
import { requireStaffSession } from "@/lib/admin/session";
import { isMissingRelation } from "@/lib/perspectives/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Thematic collections" };

export default function AdminCollectionsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  return <AdminPage><AdminCollectionsSession searchParams={searchParams} /></AdminPage>;
}

async function AdminCollectionsSession({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  await requireStaffSession("/admin/perspectives/collections");
  const notices = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p>Collections are unavailable.</p>;

  const [{ data: collections, error }, { data: published }] = await Promise.all([
    supabase.from("perspective_thematic_collections").select("id,slug,title,description,topic,published,display_order").order("updated_at", { ascending: false }),
    supabase.from("perspective_contributions").select("id,title,contribution_type").eq("visibility", "public").eq("moderation_status", "published").order("published_at", { ascending: false }).limit(80),
  ]);
  if (error) {
    return (
      <p role="alert">
        {isMissingRelation(error)
          ? "Thematic collections are not available on this database yet."
          : "Collections could not be loaded."}
      </p>
    );
  }

  const collectionIds = (collections ?? []).map((item) => item.id);
  const { data: items } = collectionIds.length
    ? await supabase.from("perspective_thematic_collection_items").select("collection_id,contribution_id,display_order").in("collection_id", collectionIds).order("display_order")
    : { data: [] };
  const titles = new Map((published ?? []).map((item) => [item.id, item]));

  return (
    <main className="space-y-10">
      <header>
        <p className="text-sm tracking-[0.14em] text-gold-deep">Human Perspectives</p>
        <h1 className="mt-3 text-4xl text-navy">Thematic collections</h1>
        <p className="mt-4 max-w-2xl leading-relaxed">
          Staff curate these collections. Membership is limited to published perspectives and proposals.
          Collections are unpublished until a reviewer publishes them with a reason.
        </p>
        <Link href="/admin/perspectives" className="mt-4 inline-flex text-sm text-navy underline decoration-gold underline-offset-4">Back to perspectives review</Link>
        {notices.error ? <p role="alert" className="mt-6 border border-line p-4 text-sm">The last collection change could not be completed.</p> : null}
        {notices.notice ? <p role="status" className="mt-6 border border-line p-4 text-sm">The collection record was updated.</p> : null}
      </header>

      <section className="border border-line bg-white p-5 sm:p-6">
        <h2 className="text-2xl text-navy">Create a collection</h2>
        <form action={createThematicCollection} className="mt-5 grid gap-4">
          <label className="text-sm font-medium text-navy">Title<input name="title" required minLength={3} maxLength={120} className="mt-2 min-h-11 w-full border border-line px-3 font-normal" /></label>
          <label className="text-sm font-medium text-navy">Optional slug<input name="slug" maxLength={80} className="mt-2 min-h-11 w-full border border-line px-3 font-normal" /></label>
          <label className="text-sm font-medium text-navy">Description<textarea name="description" required minLength={10} maxLength={1000} rows={3} className="mt-2 w-full border border-line p-3 font-normal" /></label>
          <label className="text-sm font-medium text-navy">
            Theme
            <select name="topic" className="mt-2 min-h-11 w-full border border-line px-3 font-normal">
              {CONTRIBUTION_TOPICS.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-navy">Reason<textarea name="reason" required minLength={3} maxLength={2000} rows={2} className="mt-2 w-full border border-line p-3 font-normal" /></label>
          <button type="submit" className="inline-flex min-h-11 w-fit items-center bg-navy px-4 text-sm text-ivory">Create unpublished collection</button>
        </form>
      </section>

      {(collections ?? []).map((collection) => {
        const members = (items ?? []).filter((item) => item.collection_id === collection.id);
        return (
          <article key={collection.id} className="border border-line bg-white p-5 sm:p-6">
            <p className="text-xs uppercase tracking-wider text-gold-deep">{collection.published ? "Published" : "Unpublished"} · {collection.topic}</p>
            <h2 className="mt-2 text-2xl text-navy">{collection.title}</h2>
            <p className="mt-2 text-sm text-slate">{collection.description}</p>
            <p className="mt-2 text-xs text-slate">Public path: /perspectives/collections/{collection.slug}</p>

            <form action={updateThematicCollection} className="mt-5 grid gap-3">
              <input type="hidden" name="id" value={collection.id} />
              <label className="text-sm font-medium text-navy">Title<input name="title" defaultValue={collection.title} required minLength={3} maxLength={120} className="mt-2 min-h-11 w-full border border-line px-3 font-normal" /></label>
              <label className="text-sm font-medium text-navy">Description<textarea name="description" defaultValue={collection.description} required minLength={10} maxLength={1000} rows={3} className="mt-2 w-full border border-line p-3 font-normal" /></label>
              <label className="text-sm font-medium text-navy">
                Theme
                <select name="topic" defaultValue={collection.topic} className="mt-2 min-h-11 w-full border border-line px-3 font-normal">
                  {CONTRIBUTION_TOPICS.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-navy">Update reason<textarea name="reason" required minLength={3} maxLength={2000} rows={2} className="mt-2 w-full border border-line p-3 font-normal" /></label>
              <button type="submit" className="inline-flex min-h-11 w-fit items-center border border-navy px-4 text-sm text-navy">Save collection details</button>
            </form>

            <form action={setThematicCollectionPublished} className="mt-5 space-y-3">
              <input type="hidden" name="id" value={collection.id} />
              <input type="hidden" name="published" value={collection.published ? "no" : "yes"} />
              <label className="block text-sm font-medium text-navy">Publication reason<textarea name="reason" required minLength={3} maxLength={2000} rows={2} className="mt-2 w-full border border-line p-3 font-normal" /></label>
              <button type="submit" className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">
                {collection.published ? "Unpublish collection" : "Publish collection"}
              </button>
            </form>

            <section className="mt-6">
              <h3 className="text-lg text-navy">Published contributions in this collection</h3>
              {members.length ? (
                <ul className="mt-3 space-y-3">
                  {members.map((item) => (
                    <li key={item.contribution_id} className="flex flex-col gap-2 border border-line p-3 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-sm text-navy">{titles.get(item.contribution_id)?.title || item.contribution_id}</span>
                      <form action={removeThematicCollectionItem}>
                        <input type="hidden" name="collectionId" value={collection.id} />
                        <input type="hidden" name="contributionId" value={item.contribution_id} />
                        <button type="submit" className="min-h-10 border border-navy px-3 text-xs text-navy">Remove</button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-sm text-slate">No contributions have been added yet.</p>}

              <form action={addThematicCollectionItem} className="mt-4 grid gap-3">
                <input type="hidden" name="collectionId" value={collection.id} />
                <label className="text-sm font-medium text-navy">
                  Add a published contribution
                  <select name="contributionId" required className="mt-2 min-h-11 w-full border border-line px-3 font-normal">
                    <option value="">Choose a published perspective or proposal</option>
                    {(published ?? []).map((item) => (
                      <option key={item.id} value={item.id}>{item.contribution_type} · {item.title}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium text-navy">Reason<textarea name="reason" required minLength={3} maxLength={2000} rows={2} className="mt-2 w-full border border-line p-3 font-normal" /></label>
                <button type="submit" className="inline-flex min-h-11 w-fit items-center border border-navy px-4 text-sm text-navy">Add to collection</button>
              </form>
            </section>
          </article>
        );
      })}
    </main>
  );
}
