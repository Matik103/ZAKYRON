import Link from "next/link";
import { createPerspectiveComment, reportPerspectiveComment } from "@/lib/perspectives/discussion-actions";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

const REPORT_REASONS = [
  ["harassment", "Harassment"],
  ["hate_or_discrimination", "Hate or discrimination"],
  ["personal_information", "Private information"],
  ["spam", "Spam"],
  ["threat_or_violence", "Threat or violence"],
  ["other", "Other"],
] as const;

export async function PerspectiveDiscussion({ perspectiveId }: { perspectiveId: string }) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p className="mt-14 border-t border-line pt-8 text-sm text-slate">Discussion is unavailable right now.</p>;
  const user = await currentUser();
  const { data, error } = await supabase
    .from("perspective_comments")
    .select("id,body,parent_comment_id,created_at")
    .eq("perspective_id", perspectiveId)
    .eq("moderation_status", "visible")
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) {
    return <p className="mt-14 border-t border-line pt-8 text-sm text-slate">Discussion could not be loaded. Please try again shortly.</p>;
  }
  const comments = data ?? [];
  const top = comments.filter((item) => !item.parent_comment_id);
  const replies = comments.filter((item) => item.parent_comment_id);
  return (
    <section className="mt-14 border-t border-line pt-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-gold-deep">Community discussion</p>
          <h2 className="mt-2 text-2xl text-navy">Thoughts and responses</h2>
        </div>
        <p className="text-xs text-slate">{comments.length} visible contributions</p>
      </div>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate">Keep the conversation thoughtful and respectful. Replies are limited to one level. Report content that may harm or expose someone.</p>
      {user ? (
        <form action={createPerspectiveComment} className="mt-6 border border-line bg-white p-4">
          <input type="hidden" name="perspectiveId" value={perspectiveId} />
          <label className="block text-sm text-navy">Add a comment<textarea name="body" required minLength={2} maxLength={4000} rows={4} className="mt-2 w-full border border-line bg-white p-3 text-sm text-ink" placeholder="Contribute to the discussion…" /></label>
          <button className="mt-3 min-h-10 bg-navy px-4 text-sm text-ivory" type="submit">Post comment</button>
          <p className="mt-2 text-xs text-slate">Maximum 5 comments per minute. Your account identity is not displayed publicly.</p>
        </form>
      ) : (
        <p className="mt-6 border border-line p-4 text-sm text-slate"><Link href="/account/sign-in" className="text-navy underline">Sign in</Link> to join the discussion.</p>
      )}
      <div className="mt-8 space-y-5">
        {top.map((comment) => (
          <article key={comment.id} className="border-b border-line pb-5">
            <p className="text-xs text-slate">Community member · {new Date(comment.created_at).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">{comment.body}</p>
            {user ? (
              <div className="mt-3 flex flex-wrap items-start gap-4">
                <details>
                  <summary className="cursor-pointer text-xs text-navy underline underline-offset-4">Reply</summary>
                  <form action={createPerspectiveComment} className="mt-3 w-full max-w-lg">
                    <input type="hidden" name="perspectiveId" value={perspectiveId} />
                    <input type="hidden" name="parentId" value={comment.id} />
                    <textarea name="body" required minLength={2} maxLength={4000} rows={3} className="w-full border border-line p-3 text-sm text-ink" placeholder="Write a reply…" />
                    <button className="mt-2 min-h-9 border border-navy px-3 text-xs text-navy">Post reply</button>
                  </form>
                </details>
                <ReportForm commentId={comment.id} perspectiveId={perspectiveId} />
              </div>
            ) : null}
            {replies.filter((reply) => reply.parent_comment_id === comment.id).map((reply) => (
              <div key={reply.id} className="ml-5 mt-4 border-l-2 border-line pl-4">
                <p className="text-xs text-slate">Community member · reply</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{reply.body}</p>
                {user ? <div className="mt-2"><ReportForm commentId={reply.id} perspectiveId={perspectiveId} /></div> : null}
              </div>
            ))}
          </article>
        ))}
      </div>
      {comments.length === 0 ? <p className="mt-6 border border-line p-5 text-sm text-slate">No comments yet. A respectful conversation can begin here.</p> : null}
    </section>
  );
}

function ReportForm({ commentId, perspectiveId }: { commentId: string; perspectiveId: string }) {
  return (
    <details>
      <summary className="cursor-pointer text-xs text-slate underline underline-offset-4">Report</summary>
      <form action={reportPerspectiveComment} className="mt-3 w-64 space-y-2">
        <input type="hidden" name="commentId" value={commentId} />
        <input type="hidden" name="perspectiveId" value={perspectiveId} />
        <select name="reason" className="w-full border border-line p-2 text-xs">
          {REPORT_REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <textarea name="details" maxLength={1200} rows={2} className="w-full border border-line p-2 text-xs" placeholder="Optional context" />
        <button className="border border-line px-3 py-2 text-xs">Submit report</button>
      </form>
    </details>
  );
}
