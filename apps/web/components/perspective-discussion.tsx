"use client";

import { useActionState } from "react";
import { createPerspectiveComment, reportPerspectiveTarget } from "@/lib/perspectives/actions";
import { REPORT_REASONS } from "@/lib/perspectives/input";

export type PublicComment = {
  id: string;
  parent_comment_id: string | null;
  body: string;
  created_at: string;
};

const REPORT_REASON_LABELS: Record<(typeof REPORT_REASONS)[number], string> = {
  harassment: "Harassment or targeted abuse",
  privacy: "Private or identifying information",
  threat: "Threats or encouragement of harm",
  spam: "Spam or disruptive content",
  misinformation: "Potentially misleading information",
  copyright: "Copyright or rights concern",
  other: "Another concern",
};

function formatCommentDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function CommentText({ comment }: { comment: PublicComment }) {
  const date = formatCommentDate(comment.created_at);
  return (
    <div>
      {date ? (
        <time dateTime={comment.created_at} className="mb-2 block text-xs text-slate">
          {date}
        </time>
      ) : null}
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{comment.body}</p>
    </div>
  );
}

export function PerspectiveDiscussion({
  contributionId,
  comments,
  signedIn,
}: {
  contributionId: string;
  comments: PublicComment[];
  signedIn: boolean;
}) {
  const roots = comments.filter((comment) => !comment.parent_comment_id);
  return (
    <section className="mt-12 border-t border-line pt-8" aria-labelledby="discussion-heading">
      <h2 id="discussion-heading" className="text-2xl text-navy">
        Public discussion
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">
        Comments are reviewed by a person before they appear. Replies stay one level deep. Discussion is provided for considered exchange, not popularity or ranking.
      </p>
      {roots.length ? (
        <ol className="mt-6 space-y-5" aria-label="Approved comments">
          {roots.map((comment) => (
            <li key={comment.id} className="border border-line bg-white p-4 sm:p-5">
              <CommentText comment={comment} />
              <ReportForm commentId={comment.id} contributionId={contributionId} signedIn={signedIn} />
              {comments.some((reply) => reply.parent_comment_id === comment.id) ? (
                <ol className="mt-4 space-y-4 border-l border-line pl-4" aria-label="Approved replies">
                  {comments
                    .filter((reply) => reply.parent_comment_id === comment.id)
                    .map((reply) => (
                      <li key={reply.id}>
                        <CommentText comment={reply} />
                        <ReportForm commentId={reply.id} contributionId={contributionId} signedIn={signedIn} />
                      </li>
                    ))}
                </ol>
              ) : null}
              {signedIn ? <CommentForm contributionId={contributionId} parentCommentId={comment.id} label="Reply" /> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 border border-line px-4 py-5 text-sm text-slate">
          No comments have been approved for this contribution yet. New comments are held for human review before they appear here.
        </p>
      )}
      {signedIn ? (
        <div className="mt-7 border-t border-line pt-6">
          <h3 className="text-lg text-navy">Contribute to the discussion</h3>
          <CommentForm contributionId={contributionId} label="Add a comment" />
        </div>
      ) : (
        <p className="mt-6 text-sm">
          <a href={`/account/sign-in?next=/perspectives/${contributionId}`} className="text-navy underline decoration-gold underline-offset-4">
            Sign in to comment or report
          </a>
        </p>
      )}
      <ReportForm contributionId={contributionId} signedIn={signedIn} />
    </section>
  );
}

function CommentForm({
  contributionId,
  parentCommentId,
  label,
}: {
  contributionId: string;
  parentCommentId?: string;
  label: string;
}) {
  const [message, action, pending] = useActionState(createPerspectiveComment, "");
  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="contributionId" value={contributionId} />
      {parentCommentId ? <input type="hidden" name="parentCommentId" value={parentCommentId} /> : null}
      <label className="block text-sm text-navy">
        {label}
        <textarea
          name="body"
          required
          minLength={2}
          maxLength={5000}
          rows={parentCommentId ? 3 : 4}
          aria-describedby={parentCommentId ? undefined : "discussion-review-note"}
          className="mt-2 w-full border border-line bg-white p-3 text-ink"
        />
      </label>
      {!parentCommentId ? (
        <p id="discussion-review-note" className="text-xs leading-relaxed text-slate">
          Your comment will be sent to the moderation queue and will only become public after approval.
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="min-h-11 border border-navy px-4 text-sm text-navy disabled:opacity-60">
        {pending ? "Sending…" : "Submit for review"}
      </button>
      {message ? (
        <p role="status" aria-live="polite" className="text-sm text-slate">
          {message}
        </p>
      ) : null}
    </form>
  );
}

function ReportForm({
  contributionId,
  commentId,
  signedIn,
}: {
  contributionId: string;
  commentId?: string;
  signedIn: boolean;
}) {
  const [message, action, pending] = useActionState(reportPerspectiveTarget, "");
  if (!signedIn) return null;
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-xs text-navy underline decoration-gold underline-offset-4">
        {commentId ? "Report this comment" : "Report this contribution"}
      </summary>
      <form action={action} className="mt-3 space-y-3 border border-line p-3">
        <input type="hidden" name="contributionId" value={commentId ? "" : contributionId} />
        {commentId ? <input type="hidden" name="commentId" value={commentId} /> : null}
        <label className="block text-sm text-navy">
          Reason
          <select name="reason" required defaultValue="other" className="mt-2 min-h-11 w-full border border-line bg-white px-3">
            {REPORT_REASONS.map((reason) => (
              <option key={reason} value={reason}>
                {REPORT_REASON_LABELS[reason]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-navy">
          Details (optional)
          <textarea name="details" maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3" />
        </label>
        <button type="submit" disabled={pending} className="min-h-11 border border-navy px-4 text-sm text-navy disabled:opacity-60">
          {pending ? "Sending…" : "Send report"}
        </button>
        {message ? (
          <p role="status" aria-live="polite" className="text-sm text-slate">
            {message}
          </p>
        ) : null}
      </form>
    </details>
  );
}
