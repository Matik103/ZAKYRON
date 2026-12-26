import type { Metadata } from "next";
import Link from "next/link";
import { AdminPage } from "@/components/admin/admin-page";
import { ArchiveMediaList } from "@/components/archive-media-list";
import {
  moderatePerspective,
  moderatePerspectiveComment,
  reviewPerspectiveAppeal,
  reviewPerspectiveReport,
} from "@/lib/perspectives/actions";
import { requireStaffSession } from "@/lib/admin/session";
import { programmeFor, subcategoryLabel } from "@/lib/programmes/taxonomy";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Perspectives review" };

export default function AdminPerspectivesPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  return <AdminPage><AdminPerspectivesSession searchParams={searchParams} /></AdminPage>;
}

async function AdminPerspectivesSession({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  await requireStaffSession("/admin/perspectives");
  const notices = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p>The perspectives queue is unavailable.</p>;

  const [contributionResult, commentResult, reportResult, appealResult, historyResult] = await Promise.all([
    supabase.from("perspective_contributions").select("id,contribution_type,title,body,topic,programme_key,subcategory_key,public_display_name,human_authorship_attested,evidence_kind,source_note").eq("visibility", "public").eq("moderation_status", "pending_review").order("created_at", { ascending: true }),
    supabase.from("perspective_comments").select("id,contribution_id,parent_comment_id,body,created_at").eq("moderation_status", "pending_review").order("created_at", { ascending: true }),
    supabase.from("perspective_reports").select("id,contribution_id,comment_id,reason,details,status,created_at").in("status", ["open", "reviewing"]).order("created_at", { ascending: true }),
    supabase.from("perspective_appeals").select("id,contribution_id,reason,status,created_at").eq("status", "open").order("created_at", { ascending: true }),
    supabase.from("perspective_moderation_events").select("id,contribution_id,comment_id,decision,reason,created_at").order("created_at", { ascending: false }).limit(20),
  ]);

  if (contributionResult.error || commentResult.error || reportResult.error || appealResult.error || historyResult.error) {
    return <p role="alert" className="border border-line p-5 text-sm">The perspectives queue could not be loaded completely. No empty-queue state is shown.</p>;
  }

  const contributions = contributionResult.data ?? [];
  const comments = commentResult.data ?? [];
  const reports = reportResult.data ?? [];
  const appeals = appealResult.data ?? [];
  const history = historyResult.data ?? [];

  return (
    <main className="space-y-12">
      <header>
        <p className="text-sm tracking-[0.14em] text-gold-deep">Human Perspectives</p>
        <h1 className="mt-3 text-4xl text-navy">Contributions, comments, reports, and appeals</h1>
        <p className="mt-4 max-w-2xl leading-relaxed">These are the public submissions ordinary contributors send for review. Every decision needs a reason and is written to the append-only moderation history.</p>
        <p className="mt-3"><Link href="/admin/perspectives/collections" className="text-sm text-navy underline decoration-gold underline-offset-4">Manage thematic collections</Link></p>
        {notices.error ? <p role="alert" className="mt-6 border border-line p-4 text-sm">{notices.error === "authorship-required" ? "Confirm that the submission is human-authored before publishing it." : "The last moderation action could not be completed. Check the reason and try again."}</p> : null}
        {notices.notice ? <p role="status" className="mt-6 border border-line p-4 text-sm">The moderation record was updated.</p> : null}
      </header>

      <section>
        <h2 className="text-2xl text-navy">Contributions waiting for review</h2>
        {contributions.length ? contributions.map((item) => (
          <article key={item.id} className="mt-5 border border-line bg-white p-6">
            <p className="text-xs uppercase tracking-wider text-gold-deep">
              {item.contribution_type} · {item.topic}
              {item.programme_key ? ` · ${programmeFor(item.programme_key)?.label} / ${subcategoryLabel(item.programme_key, item.subcategory_key)}` : ""}
            </p>
            <h3 className="mt-2 text-xl text-navy">{item.title}</h3>
            <p className="mt-2 text-xs text-slate">Proposed attribution: {item.public_display_name || "A ZAKYRON contributor"}</p>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{item.body}</p>
            {item.source_note ? <p className="mt-3 text-sm text-slate">Source: {item.source_note}</p> : null}
            <ArchiveMediaList parentType="perspective_contribution" parentId={item.id} title="Submitted supporting media" />
            <form action={moderatePerspective} className="mt-6 space-y-3">
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="returnTo" value="/admin/perspectives" />
              <p className="text-sm">Check whether this submission is human-authored or AI-generated, then approve it, return it for resubmission, or cancel it.</p>
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" name="humanAuthorship" value="yes" className="mt-1" />
                <span>I reviewed this submission and confirm it is human-authored, not AI-generated.</span>
              </label>
              <label className="block text-sm text-navy">Review reason<textarea name="reason" required minLength={3} maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3 text-ink" /></label>
              <div className="flex flex-wrap gap-2">
                <button name="decision" value="published" type="submit" className="min-h-10 border border-navy px-3 text-xs text-navy">Approve and publish</button>
                <button name="decision" value="returned" type="submit" className="min-h-10 border border-navy px-3 text-xs text-navy">Return for resubmission</button>
                <button name="decision" value="removed" type="submit" className="min-h-10 border border-navy px-3 text-xs text-navy">Cancel</button>
              </div>
            </form>
          </article>
        )) : <p className="mt-4 border border-line p-6 text-sm text-slate">No contributions are waiting for review.</p>}
      </section>

      <section>
        <h2 className="text-2xl text-navy">Comments waiting for review</h2>
        {comments.length ? comments.map((comment) => (
          <article key={comment.id} className="mt-5 border border-line bg-white p-6">
            <p className="text-xs text-slate">{comment.parent_comment_id ? "Reply" : "Comment"}</p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{comment.body}</p>
            <form action={moderatePerspectiveComment} className="mt-4 space-y-3">
              <input type="hidden" name="id" value={comment.id} />
              <input type="hidden" name="returnTo" value="/admin/perspectives" />
              <label className="block text-sm text-navy">Review reason<textarea name="reason" required minLength={3} maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3 text-ink" /></label>
              <div className="flex flex-wrap gap-2">
                {["published", "hidden", "removed"].map((decision) => (
                  <button key={decision} name="decision" value={decision} type="submit" className="min-h-10 border border-navy px-3 text-xs text-navy">{decision}</button>
                ))}
              </div>
            </form>
          </article>
        )) : <p className="mt-4 border border-line p-6 text-sm text-slate">No comments are waiting for review.</p>}
      </section>

      <section>
        <h2 className="text-2xl text-navy">Open reports</h2>
        {reports.length ? reports.map((report) => (
          <article key={report.id} className="mt-5 border border-line bg-white p-5">
            <p className="text-sm text-navy">Report reason: {report.reason.replaceAll("_", " ")}</p>
            {report.details ? <p className="mt-2 whitespace-pre-wrap text-sm text-slate">{report.details}</p> : null}
            <form action={reviewPerspectiveReport} className="mt-3 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={report.id} />
              <input type="hidden" name="returnTo" value="/admin/perspectives" />
              {["reviewing", "resolved", "dismissed"].map((status) => (
                <button key={status} name="status" value={status} className="min-h-10 border border-navy px-3 text-xs text-navy">{status}</button>
              ))}
            </form>
          </article>
        )) : <p className="mt-4 border border-line p-6 text-sm text-slate">No open reports.</p>}
      </section>

      <section>
        <h2 className="text-2xl text-navy">Appeals for second review</h2>
        {appeals.length ? appeals.map((appeal) => (
          <article key={appeal.id} className="mt-5 border border-line bg-white p-5">
            <p className="whitespace-pre-wrap text-sm">{appeal.reason}</p>
            <form action={reviewPerspectiveAppeal} className="mt-4 space-y-3">
              <input type="hidden" name="id" value={appeal.id} />
              <input type="hidden" name="contributionId" value={appeal.contribution_id} />
              <input type="hidden" name="returnTo" value="/admin/perspectives" />
              <label className="block text-sm text-navy">Second-review reason<textarea name="reason" required minLength={3} maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3" /></label>
              <div className="flex flex-wrap gap-2">
                <button name="decision" value="upheld" className="min-h-10 border border-navy px-3 text-xs text-navy">Uphold earlier decision</button>
                <button name="decision" value="overturned" className="min-h-10 border border-navy px-3 text-xs text-navy">Overturn and return to review</button>
              </div>
            </form>
          </article>
        )) : <p className="mt-4 border border-line p-6 text-sm text-slate">No appeals are waiting for second review.</p>}
      </section>

      <section>
        <h2 className="text-2xl text-navy">Recent moderation history</h2>
        {history.length ? (
          <ol className="mt-4 divide-y divide-line border-y border-line">
            {history.map((event) => (
              <li key={event.id} className="py-3 text-sm">
                <p className="text-navy">{event.decision}</p>
                <p className="mt-1 text-slate">{event.reason}</p>
              </li>
            ))}
          </ol>
        ) : <p className="mt-4 text-sm text-slate">No moderation events have been recorded yet.</p>}
      </section>
    </main>
  );
}
