import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { resolvePerspectiveAppeal } from "@/lib/perspectives/lifecycle-actions";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata = { title: "Human Perspectives appeals" };

export default function AppealsModerationPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-16">
      <Link href="/perspectives/moderation" className="text-sm text-navy underline">← Moderation workspace</Link>
      <p className="mt-8 text-xs uppercase tracking-wider text-gold-deep">Restricted workspace</p>
      <h1 className="mt-3 text-3xl text-navy">Moderation appeals</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate">Appeals are reviewed separately from the original moderation decision where staffing permits. Overturning an appeal returns the contribution to pending review; it does not publish it automatically.</p>
      <Suspense fallback={<p className="mt-8 text-sm text-slate">Loading appeal queue…</p>}>
        <AppealsQueue />
      </Suspense>
    </main>
  );
}

async function AppealsQueue() {
  const user = await currentUser();
  if (user?.app_metadata?.zakyron_moderator !== true) redirect("/perspectives");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p className="mt-8">Appeals are unavailable.</p>;
  const { data, error } = await supabase
    .from("perspective_moderation_appeals")
    .select("id,contribution_id,reason,created_at,status")
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  return (
    <>
      {error ? <p role="alert" className="mt-8 border border-line p-4 text-sm">The appeal queue could not be loaded.</p> : null}
      {!error && !data?.length ? <p className="mt-8 text-sm text-slate">No pending appeals.</p> : null}
      <div className="mt-8 space-y-5">
        {data?.map((appeal) => (
          <article key={appeal.id} className="border border-line bg-white p-5">
            <p className="text-xs uppercase tracking-wider text-gold-deep">Submitted {new Date(appeal.created_at).toLocaleDateString("en")}</p>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{appeal.reason}</p>
            <form action={resolvePerspectiveAppeal} className="mt-5 space-y-3">
              <input type="hidden" name="appealId" value={appeal.id} />
              <label className="block text-sm text-navy">Reviewer note
                <textarea name="note" maxLength={2000} rows={3} className="mt-2 w-full border border-line p-3" />
              </label>
              <div className="flex flex-wrap gap-2">
                <button name="decision" value="upheld" className="min-h-10 border border-line px-3 text-xs">Uphold decision</button>
                <button name="decision" value="overturned" className="min-h-10 bg-navy px-3 text-xs text-ivory">Overturn and return to review</button>
                <button name="decision" value="closed" className="min-h-10 border border-line px-3 text-xs">Close appeal</button>
              </div>
            </form>
          </article>
        ))}
      </div>
    </>
  );
}
