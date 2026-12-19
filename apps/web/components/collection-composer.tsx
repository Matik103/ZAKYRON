"use client";

import { useActionState } from "react";
import { saveThematicCollection } from "@/lib/perspectives/proposal-actions";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink";
const topics = [
  "Human dignity and rights", "Society and governance", "Education and learning",
  "Health and wellbeing", "Work and economic life", "Family and relationships",
  "Culture and identity", "Science and technology", "Environment and future generations",
  "Philosophy and meaning", "Peace and conflict", "Community and belonging",
];

export function CollectionComposer({
  collectionId,
  slug,
  title,
  description,
  topic,
  published,
  displayOrder,
}: {
  collectionId?: string;
  slug?: string;
  title?: string;
  description?: string;
  topic?: string;
  published?: boolean;
  displayOrder?: number;
}) {
  const [message, action, pending] = useActionState(saveThematicCollection, "");
  return (
    <form action={action} className="mt-5 space-y-4 border border-line bg-white p-5">
      {collectionId ? <input type="hidden" name="collectionId" value={collectionId}/> : null}
      <label className="block text-sm text-navy">Slug<input name="slug" required minLength={3} maxLength={80} defaultValue={slug} className={field} placeholder="water-stewardship"/></label>
      <label className="block text-sm text-navy">Title<input name="title" required minLength={3} maxLength={120} defaultValue={title} className={field}/></label>
      <label className="block text-sm text-navy">Description<textarea name="description" required minLength={10} maxLength={1000} rows={3} defaultValue={description} className="mt-2 w-full border border-line bg-white p-3 text-ink"/></label>
      <label className="block text-sm text-navy">Theme<select name="topic" defaultValue={topic ?? topics[0]} className={field}>{topics.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label className="block text-sm text-navy">Display order<input name="displayOrder" type="number" defaultValue={displayOrder ?? 0} className={field}/></label>
      <label className="flex items-start gap-3 text-sm leading-relaxed"><input type="checkbox" name="published" value="yes" defaultChecked={published} className="mt-1"/><span>Publish this collection. Unpublished collections stay hidden from public pages.</span></label>
      <button type="submit" disabled={pending} className="min-h-11 bg-navy px-5 text-sm text-ivory disabled:opacity-60">{pending ? "Saving collection…" : collectionId ? "Save collection" : "Create collection"}</button>
      {message ? <p role="status" className="border border-line p-4 text-sm text-navy">{message}</p> : null}
    </form>
  );
}
