import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  moderatePerspective,
  moderatePerspectiveComment,
  reviewPerspectiveAppeal,
  reviewPerspectiveReport,
} from "@/lib/perspectives/actions";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";
import { ArchiveMediaList } from "@/components/archive-media-list";
import { programmeFor, subcategoryLabel } from "@/lib/programmes/taxonomy";

export const metadata = { title: "Human Perspectives moderation" };

export default function ModerationPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">Restricted workspace</p>
      <h1 className="mt-3 text-4xl text-navy">Human Perspectives moderation</h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed">
        Access requires the out-of-band <code>app_metadata.zakyron_moderator</code> claim. This application does not provide role assignment.
        Every decision needs a reason and is written to the append-only moderation history.
      </p>
      <Suspense fallback={<p className="mt-8 text-sm text-slate">Loading moderation queue…</p>}>
        <ModerationQueue searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ModerationQueue({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const user = await currentUser();
  if (user?.app_metadata?.zakyron_moderator !== true) redirect("/perspectives");
  const notices = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p className="mt-8">Moderation unavailable.</p>;

  const [{ data: contributions }, { data: comments }, { data: reports }, { data: appeals }, { data: history }] = await Promise.all([
    supabase
      .from("perspective_contributions")
      .select("id,contribution_type,title,body,topic,programme_key,subcategory_key,public_display_name,human_authorship_attested,evidence_kind,source_note")
      .eq("visibility", "public")
      .eq("moderation_status", "pending_review")
      .order("created_at", { ascending: true }),
    supabase
      .from("perspective_comments")
      .select("id,contribution_id,parent_comment_id,body,created_at")
      .eq("moderation_status", "pending_review")
      .order("created_at", { ascending: true }),
    supabase.from("perspective_reports").select("id,contribution_id,comment_id,reason,details,status,created_at").in("status", ["open", "reviewing"]).order("created_at", { ascending: true }),
    supabase.from("perspective_appeals").select("id,contribution_id,reason,status,created_at").eq("status", "open").order("created_at", { ascending: true }),
    supabase.from("perspective_moderation_events").select("id,contribution_id,comment_id,decision,reason,created_at").order("created_at", { ascending: false }).limit(20),
  ]);

  return (
    <div className="mt-8 space-y-12">
      {notices.error ? <p role="alert" className="border border-line p-4 text-sm">The last moderation action could not be completed. Check the reason and try again.</p> : null}
      {notices.notice ? <p role="status" className="border border-line p-4 text-sm">The moderation record was updated.</p> : null}

      <section>
        <h2 className="text-2xl text-navy">Contributions waiting for review</h2>
        {contributions?.length ? (
          <div className="mt-6 space-y-5">
            {contributions.map((item) => (
              <article key={item.id} className="border border-line bg-white p-6">
                <p className="text-xs uppercase tracking-wider text-gold-deep">
                  {item.contribution_type} · {item.topic}
                  {item.programme_key ? ` · ${programmeFor(item.programme_key)?.label} / ${subcategoryLabel(item.programme_key, item.subcategory_key)}` : ""}
                </p>
                <h3 className="mt-2 text-xl text-navy">{item.title}</h3>
                <p className="mt-2 text-xs text-slate">Proposed attribution: {item.public_display_name || "A ZAKYRON contributor"}</p>
                <p className="mt-2 text-xs text-slate">
                  Human authorship: {item.human_authorship_attested ? "attested" : "missing — do not publish until the contributor re-attests"}
                </p>
                {item.evidence_kind ? <p className="mt-2 text-xs text-slate">Evidence kind: {item.evidence_kind.replaceAll("_", " ")}</p> : null}
                <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{item.body}</p>
                {item.source_note ? <p className="mt-3 text-sm text-slate">Source: {item.source_note}</p> : null}
                <ArchiveMediaList parentType="perspective_contribution" parentId={item.id} title="Submitted supporting media" />
                {item.human_authorship_attested ? (
                  <form action={moderatePerspective} className="mt-6 space-y-3">
                    <input type="hidden" name="id" value={item.id} />
                    <label className="block text-sm text-navy">
                      Review reason
                      <textarea name="reason" required minLength={3} maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {["published", "returned", "hidden", "removed"].map((decision) => (
                        <button key={decision} name="decision" value={decision} type="submit" className="min-h-10 border border-navy px-3 text-xs text-navy">
                          {decision === "published" ? "Approve and publish" : decision}
                        </button>
                      ))}
                    </div>
                  </form>
                ) : (
                  <p className="mt-4 text-sm">This legacy submission cannot be published until the contributor confirms human authorship.</p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 border border-line p-6 text-sm text-slate">No contributions are waiting for review.</p>
        )}
      </section>

      <section>
        <h2 className="text-2xl text-navy">Comments waiting for review</h2>
        {comments?.length ? (
          <div className="mt-6 space-y-5">
            {comments.map((comment) => (
              <article key={comment.id} className="border border-line bg-white p-6">
                <p className="text-xs text-slate">{comment.parent_comment_id ? "Reply" : "Comment"} on contribution {comment.contribution_id}</p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{comment.body}</p>
                <form action={moderatePerspectiveComment} className="mt-4 space-y-3">
                  <input type="hidden" name="id" value={comment.id} />
                  <label className="block text-sm text-navy">
                    Review reason
                    <textarea name="reason" required minLength={3} maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {["published", "hidden", "removed"].map((decision) => (
                      <button key={decision} name="decision" value={decision} type="submit" className="min-h-10 border border-navy px-3 text-xs text-navy">
                        {decision}
                      </button>
                    ))}
                  </div>
                </form>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 border border-line p-6 text-sm text-slate">No comments are waiting for review.</p>
        )}
      </section>

      <section>
        <h2 className="text-2xl text-navy">Open reports</h2>
        {reports?.length ? (
          <ul className="mt-6 space-y-4">
            {reports.map((report) => (
              <li key={report.id} className="border border-line bg-white p-5">
                <p className="text-sm text-navy">
                  {report.reason} · {report.contribution_id ? `contribution ${report.contribution_id}` : `comment ${report.comment_id}`}
                </p>
                {report.details ? <p className="mt-2 text-sm text-slate">{report.details}</p> : null}
                <form action={reviewPerspectiveReport} className="mt-3 flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={report.id} />
                  {["reviewing", "resolved", "dismissed"].map((status) => (
                    <button key={status} name="status" value={status} className="min-h-10 border border-navy px-3 text-xs text-navy">
                      {status}
                    </button>
                  ))}
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 border border-line p-6 text-sm text-slate">No open reports.</p>
        )}
      </section>

      <section>
        <h2 className="text-2xl text-navy">Appeals for second review</h2>
        {appeals?.length ? (
          <div className="mt-6 space-y-4">
            {appeals.map((appeal) => (
              <article key={appeal.id} className="border border-line bg-white p-5">
                <p className="text-sm text-slate">Contribution {appeal.contribution_id}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm">{appeal.reason}</p>
                <form action={reviewPerspectiveAppeal} className="mt-4 space-y-3">
                  <input type="hidden" name="id" value={appeal.id} />
                  <input type="hidden" name="contributionId" value={appeal.contribution_id} />
                  <label className="block text-sm text-navy">
                    Second-review reason
                    <textarea name="reason" required minLength={3} maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button name="decision" value="upheld" className="min-h-10 border border-navy px-3 text-xs text-navy">
                      Uphold earlier decision
                    </button>
                    <button name="decision" value="overturned" className="min-h-10 border border-navy px-3 text-xs text-navy">
                      Overturn and return to review
                    </button>
                  </div>
                </form>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 border border-line p-6 text-sm text-slate">No appeals are waiting for second review.</p>
        )}
      </section>

      <section>
        <h2 className="text-2xl text-navy">Recent moderation history</h2>
        {history?.length ? (
          <ol className="mt-4 divide-y divide-line border-y border-line">
            {history.map((event) => (
              <li key={event.id} className="py-3 text-sm">
                <p className="text-navy">
                  {event.decision} · {event.contribution_id ? "contribution" : "comment"}
                </p>
                <p className="mt-1 text-slate">{event.reason}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-slate">No moderation events have been recorded yet.</p>
        )}
      </section>
    </div>
  );
}
