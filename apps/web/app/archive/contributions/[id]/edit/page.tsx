import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { editPerspective, unpublishPerspective, appealPerspectiveModeration } from "@/lib/perspectives/lifecycle-actions";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

const topics = [
  "Human dignity and rights", "Society and governance", "Education and learning",
  "Health and wellbeing", "Work and economic life", "Family and relationships",
  "Culture and identity", "Science and technology", "Environment and future generations",
  "Philosophy and meaning", "Peace and conflict", "Community and belonging",
];

export const metadata = { title: "Edit contribution" };

export default function EditContributionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <Link href="/archive/contributions" className="text-sm text-navy underline">← My Contributions</Link>
      <Suspense fallback={<p className="mt-8 text-sm text-slate">Loading contribution…</p>}>
        <EditContributionContent params={params} />
      </Suspense>
    </main>
  );
}

async function EditContributionContent({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p className="mt-8 text-sm text-slate">Contribution service unavailable.</p>;
  const { data, error } = await supabase
    .from("perspective_contributions")
    .select("id,contribution_type,title,body,topic,visibility,moderation_status")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) notFound();
  if (data.contribution_type === "proposal") redirect("/archive/contributions/proposal/" + id);

  const restricted = data.moderation_status === "hidden" || data.moderation_status === "removed";
  return (
    <>
      <p className="mt-8 text-xs uppercase tracking-wider text-gold-deep">Contribution · {data.visibility} · {data.moderation_status.replaceAll("_", " ")}</p>
      <h1 className="mt-3 text-3xl text-navy">Manage contribution</h1>
      {restricted ? (
        <section className="mt-8 border border-line p-5">
          <h2 className="text-xl text-navy">Request a moderation appeal</h2>
          <p className="mt-2 text-sm text-slate">This contribution is restricted. You can ask for a separate moderator to review the decision.</p>
          <form action={appealPerspectiveModeration} className="mt-5 space-y-3">
            <input type="hidden" name="id" value={data.id} />
            <label className="block text-sm text-navy">Why should this decision be reconsidered?
              <textarea name="reason" required minLength={20} maxLength={3000} rows={6} className="mt-2 w-full border border-line p-3" />
            </label>
            <button className="min-h-11 bg-navy px-5 text-sm text-ivory">Submit appeal</button>
          </form>
        </section>
      ) : (
        <form action={editPerspective} className="mt-8 space-y-5">
          <input type="hidden" name="id" value={data.id} />
          <label className="block text-sm text-navy">Title
            <input name="title" required minLength={3} maxLength={180} defaultValue={data.title} className="mt-2 min-h-12 w-full border border-line px-3" />
          </label>
          <label className="block text-sm text-navy">Contribution
            <textarea name="body" required minLength={20} maxLength={20000} rows={12} defaultValue={data.body} className="mt-2 w-full border border-line p-3" />
          </label>
          <label className="block text-sm text-navy">Topic
            <select name="topic" defaultValue={data.topic} className="mt-2 min-h-12 w-full border border-line px-3">
              {topics.map((topic) => <option key={topic}>{topic}</option>)}
            </select>
          </label>
          {data.visibility === "public" ? <p className="border border-line p-4 text-sm text-slate">Saving an edit will immediately remove the current version from public view and return the revised version to human review.</p> : null}
          <button className="min-h-11 bg-navy px-5 text-sm text-ivory">Save changes</button>
        </form>
      )}
      {data.visibility === "public" && ["pending_review", "published", "returned"].includes(data.moderation_status) ? (
        <form action={unpublishPerspective} className="mt-8 border-t border-line pt-6">
          <input type="hidden" name="id" value={data.id} />
          <h2 className="text-lg text-navy">Make this contribution private</h2>
          <p className="mt-2 text-sm text-slate">It will be removed from public feed and detail queries immediately.</p>
          <button className="mt-3 min-h-10 border border-line px-4 text-sm text-navy">Unpublish and make private</button>
        </form>
      ) : null}
    </>
  );
}
