import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { moderatePerspective } from "@/lib/perspectives/actions";
import { moderatePerspectiveComment, reviewPerspectiveReport } from "@/lib/perspectives/discussion-actions";
import { moderateProposalLifecycle } from "@/lib/perspectives/proposal-actions";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata = { title: "Human Perspectives moderation" };

export default function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; error?: string; discussion?: string; report?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">Restricted workspace</p>
      <h1 className="mt-3 text-4xl text-navy">Human Perspectives moderation</h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed">Access requires the out-of-band <code>app_metadata.zakyron_moderator</code> claim. This application does not provide role assignment.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/perspectives/moderation/appeals" className="inline-flex min-h-10 items-center border border-navy px-4 text-sm text-navy">Review moderation appeals</Link>
        <Link href="/perspectives/moderation/collections" className="inline-flex min-h-10 items-center border border-navy px-4 text-sm text-navy">Manage curated collections</Link>
      </div>
      <Suspense fallback={<p className="mt-8 text-sm text-slate">Loading moderation queue…</p>}>
        <ModerationQueue searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ModerationQueue({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; error?: string; discussion?: string; report?: string }>;
}) {
  const user = await currentUser();
  if (user?.app_metadata?.zakyron_moderator !== true) redirect("/perspectives");
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p className="mt-8">Moderation unavailable.</p>;
  const [pendingResult, publishedResult, hiddenResult, reportsResult, commentsResult, proposalResult] = await Promise.all([
    supabase.from("perspective_contributions").select("id,contribution_type,title,body,topic,public_display_name,moderation_status").eq("visibility", "public").eq("moderation_status", "pending_review").order("created_at", { ascending: true }),
    supabase.from("perspective_contributions").select("id,contribution_type,title,body,topic,public_display_name,moderation_status").eq("visibility", "public").eq("moderation_status", "published").order("published_at", { ascending: false }).limit(50),
    supabase.from("perspective_contributions").select("id,contribution_type,title,body,topic,public_display_name,moderation_status").eq("visibility", "public").eq("moderation_status", "hidden").order("updated_at", { ascending: false }).limit(50),
    supabase.from("perspective_comment_reports").select("id,comment_id,reason,details,status,created_at").eq("status", "open").order("created_at", { ascending: true }),
    supabase.from("perspective_comments").select("id,perspective_id,body,moderation_status,created_at").in("moderation_status", ["visible", "hidden"]).order("created_at", { ascending: false }).limit(100),
    supabase.from("perspective_contributions").select("id,title,topic,moderation_status").eq("contribution_type", "proposal").order("updated_at", { ascending: false }).limit(50),
  ]);
  const loadError = pendingResult.error || publishedResult.error || hiddenResult.error || reportsResult.error || commentsResult.error || proposalResult.error;
  const proposalRows = proposalResult.data ?? [];
  const proposalIds = proposalRows.map((item) => item.id);
  const { data: proposalDetails } = proposalIds.length
    ? await supabase.from("perspective_proposal_details").select("contribution_id,lifecycle_status").in("contribution_id", proposalIds)
    : { data: [] };
  const perspectives = pendingResult.data;
  const published = publishedResult.data;
  const hidden = hiddenResult.data;
  const reports = reportsResult.data;
  const comments = commentsResult.data;
  const notice = params.notice === "updated" || params.discussion === "updated" || params.report === "updated"
    ? "The moderation decision was saved."
    : null;
  const errorNotice = params.error === "unavailable"
    ? "Moderation is unavailable."
    : params.error === "not-saved"
      ? "The moderation decision could not be saved."
      : params.error === "invalid-decision"
        ? "That decision is not valid for the current contribution state."
        : params.error === "not-found"
          ? "The contribution could not be found."
          : loadError
            ? "The moderation queue could not be loaded."
            : null;

  return (
    <div className="mt-10 space-y-14">
      {notice ? <p role="status" className="border border-line p-4 text-sm text-navy">{notice}</p> : null}
      {errorNotice ? <p role="alert" className="border border-line p-4 text-sm text-navy">{errorNotice}</p> : null}
      <ContributionQueue title="Contribution submissions" empty="No contribution submissions are waiting." items={perspectives} decisions={["published", "returned", "hidden", "removed"]} />
      <ContributionQueue title="Published contributions" empty="No published contributions are available to hide." items={published} decisions={["hidden", "removed"]} />
      <ContributionQueue title="Hidden contributions" empty="No hidden contributions are waiting." items={hidden} decisions={["published", "removed"]} restore />
      <section>
        <h2 className="text-2xl text-navy">Proposal lifecycle</h2>
        <p className="mt-2 text-sm text-slate">Lifecycle labels are editorial stage notes. They do not publish a proposal or imply endorsement.</p>
        {proposalRows.length ? (
          <div className="mt-5 space-y-4">
            {proposalRows.map((proposal) => {
              const detail = proposalDetails?.find((item) => item.contribution_id === proposal.id);
              return (
                <article key={proposal.id} className="border border-line bg-white p-5">
                  <p className="text-xs uppercase tracking-wider text-gold-deep">{proposal.topic} · {proposal.moderation_status.replaceAll("_", " ")}</p>
                  <h3 className="mt-2 text-lg text-navy">{proposal.title}</h3>
                  <p className="mt-2 text-xs text-slate">Current stage: {detail?.lifecycle_status ?? "exploring"}</p>
                  <form action={moderateProposalLifecycle} className="mt-4 flex flex-wrap items-end gap-3">
                    <input type="hidden" name="proposalId" value={proposal.id}/>
                    <label className="min-w-40 text-sm text-navy">Stage
                      <select name="status" defaultValue={detail?.lifecycle_status ?? "exploring"} className="mt-2 min-h-11 w-full border border-line bg-white px-3">
                        {["exploring", "discussing", "researching", "testing", "concluded", "archived"].map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </label>
                    <label className="min-w-56 flex-1 text-sm text-navy">Reason
                      <input name="reason" maxLength={2000} className="mt-2 min-h-11 w-full border border-line bg-white px-3"/>
                    </label>
                    <button className="min-h-11 bg-navy px-4 text-sm text-ivory">Save moderator stage</button>
                  </form>
                </article>
              );
            })}
          </div>
        ) : <p className="mt-4 text-sm text-slate">No proposals are available for lifecycle review.</p>}
      </section>
      <section>
        <h2 className="text-2xl text-navy">Open community reports</h2>
        {reports?.length ? (
          <div className="mt-5 space-y-4">
            {reports.map((report) => {
              const comment = comments?.find((item) => item.id === report.comment_id);
              return (
                <article key={report.id} className="border border-line bg-white p-5">
                  <p className="text-xs uppercase tracking-wider text-gold-deep">{report.reason.replaceAll("_", " ")} · {new Date(report.created_at).toLocaleDateString("en")}</p>
                  <p className="mt-3 text-sm leading-relaxed">{comment?.body || "Reported comment is no longer available."}</p>
                  {report.details ? <p className="mt-2 text-xs text-slate">Reporter context: {report.details}</p> : null}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <form action={reviewPerspectiveReport}><input type="hidden" name="reportId" value={report.id} /><input type="hidden" name="decision" value="reviewed" /><button className="border border-navy px-3 py-2 text-xs">Mark reviewed</button></form>
                    <form action={reviewPerspectiveReport}><input type="hidden" name="reportId" value={report.id} /><input type="hidden" name="decision" value="dismissed" /><button className="border border-line px-3 py-2 text-xs">Dismiss</button></form>
                    {comment ? <form action={moderatePerspectiveComment}><input type="hidden" name="commentId" value={comment.id} /><input type="hidden" name="decision" value="hidden" /><button className="border border-navy px-3 py-2 text-xs">Hide comment</button></form> : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : <p className="mt-4 text-sm text-slate">No open reports.</p>}
      </section>
      <section>
        <h2 className="text-2xl text-navy">Comment moderation</h2>
        <p className="mt-2 text-sm text-slate">Recent visible or hidden comments. Removed comments are retained as moderation state, not displayed publicly.</p>
        {comments?.length ? (
          <div className="mt-5 space-y-3">
            {comments.map((comment) => (
              <article key={comment.id} className="border border-line p-4">
                <p className="whitespace-pre-wrap text-sm">{comment.body}</p>
                <p className="mt-2 text-xs text-slate">Status: {comment.moderation_status}</p>
                <div className="mt-3 flex gap-2">
                  {["visible", "hidden", "removed"].map((decision) => (
                    <form key={decision} action={moderatePerspectiveComment}>
                      <input type="hidden" name="commentId" value={comment.id} />
                      <input type="hidden" name="decision" value={decision} />
                      <button className="border border-line px-3 py-2 text-xs">{decision === "visible" ? "Restore" : decision}</button>
                    </form>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : <p className="mt-4 text-sm text-slate">No comments to moderate.</p>}
      </section>
    </div>
  );
}

function ContributionQueue({
  title,
  empty,
  items,
  decisions,
  restore = false,
}: {
  title: string;
  empty: string;
  items: Array<{ id: string; contribution_type: string; title: string; body: string; topic: string; public_display_name: string | null }> | null;
  decisions: string[];
  restore?: boolean;
}) {
  return (
    <section>
      <h2 className="text-2xl text-navy">{title}</h2>
      {items?.length ? (
        <div className="mt-5 space-y-5">
          {items.map((item) => (
            <article key={item.id} className="border border-line bg-white p-6">
              <p className="text-xs uppercase tracking-wider text-gold-deep">{item.contribution_type} · {item.topic}</p>
              <h3 className="mt-2 text-xl text-navy">{item.title}</h3>
              <p className="mt-2 text-xs text-slate">Proposed attribution: {item.public_display_name || "A ZAKYRON contributor"}</p>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{item.body}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {decisions.map((decision) => (
                  <form key={decision} action={moderatePerspective}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="decision" value={decision} />
                    <button type="submit" className="min-h-10 border border-navy px-3 text-xs text-navy">
                      {decision === "published" ? (restore ? "Restore and publish" : "Approve and publish") : decision}
                    </button>
                  </form>
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : <p className="mt-4 text-sm text-slate">{empty}</p>}
    </section>
  );
}
