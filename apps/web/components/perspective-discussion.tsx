"use client";

import { useActionState, useEffect, useState } from "react";
import {
  createPerspectiveComment,
  deletePerspectiveComment,
  reportPerspectiveTarget,
  updatePerspectiveComment,
} from "@/lib/perspectives/actions";
import { REPORT_REASONS } from "@/lib/perspectives/input";

export type PublicComment = {
  id: string;
  parent_comment_id: string | null;
  body: string;
  created_at: string;
  pending?: boolean;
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
  return (
    <div className="min-w-0">
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{comment.body}</p>
    </div>
  );
}

export function PerspectiveDiscussion({
  contributionId,
  comments,
  ownCommentIds = [],
  pendingOwnComments = [],
  signedIn,
  discussionOpen = true,
  panel = false,
}: {
  contributionId: string;
  comments: PublicComment[];
  ownCommentIds?: string[];
  pendingOwnComments?: PublicComment[];
  signedIn: boolean;
  discussionOpen?: boolean;
  panel?: boolean;
}) {
  const roots = comments.filter((comment) => !comment.parent_comment_id);
  const ownIds = new Set(ownCommentIds);
  const [discussionInView, setDiscussionInView] = useState(false);

  useEffect(() => {
    const node = document.getElementById("discussion");
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setDiscussionInView(Boolean(entry?.isIntersecting)),
      { rootMargin: "0px 0px -18% 0px", threshold: 0.08 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <section
      id="discussion"
      className={panel ? "rounded-sm border border-line bg-white px-4 py-5 sm:px-5 sm:py-6" : "mt-12 border-t border-line pt-8 sm:mt-16 sm:pt-10"}
      aria-labelledby="discussion-heading"
    >
      <div className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-deep">Considered exchange</p>
        <h2 id="discussion-heading" className="mt-2 scroll-mt-28 text-[1.65rem] leading-tight text-navy sm:text-3xl">Discussion</h2>
        <p className="mt-3 text-sm leading-6 text-slate">
          Signed-in members can post a comment, ask a clarifying question or reply once to another comment.
          If a comment is inappropriate, a signed-in member can report it.
        </p>
      </div>

      {!discussionOpen ? (
        <p className="mt-6 border border-line bg-[#fbfaf7] p-4 text-sm leading-relaxed text-slate">
          The author has closed further responses. The published discussion remains available to read.
        </p>
      ) : signedIn ? (
        <div className={panel ? "mt-6 border-t border-line pt-5" : "mt-6 rounded-sm border border-line bg-white p-4 sm:p-5"}>
          <h3 className="text-base font-medium text-navy">Post a comment</h3>
          <CommentForm contributionId={contributionId} label="Your comment" />
          <p className="mt-3 text-xs leading-relaxed text-slate">
            You are posting with your ZAKYRON account. Your email is not shown publicly.
          </p>
        </div>
      ) : (
        <p className="mt-6 border border-line bg-[#fbfaf7] p-4 text-sm leading-relaxed text-slate">
          <a href={`/account/sign-in?next=/perspectives/${contributionId}`} className="font-medium text-navy underline decoration-gold underline-offset-4">Sign in</a>
          {" "}to post a comment or report an inappropriate comment. You can read the public perspective without an account.
        </p>
      )}

      {pendingOwnComments.length ? (
        <section className="mt-7 space-y-4" aria-labelledby="pending-own-comments">
          <h3 id="pending-own-comments" className="text-lg text-navy">Your comments awaiting review</h3>
          <p className="text-sm text-slate">These comments are visible only to you until a reviewer approves them.</p>
          {pendingOwnComments.map((comment) => (
            <article key={comment.id} className="min-w-0 rounded-sm border border-line bg-[#fbfaf7] p-4 sm:p-5">
              <p className="mb-3 text-xs text-slate">Awaiting review · {formatCommentDate(comment.created_at) || "Date unavailable"}</p>
              <CommentText comment={comment} />
              <OwnCommentControls
                contributionId={contributionId}
                comment={comment}
                discussionOpen={discussionOpen}
              />
            </article>
          ))}
        </section>
      ) : null}

      {roots.length ? (
        <ol className="mt-7 space-y-4" aria-label="Discussion comments">
          {roots.map((comment) => (
            <li key={comment.id} className="min-w-0 rounded-sm border border-line bg-white p-4 sm:p-5">
              <p className="mb-3 text-xs text-slate">Community contribution · {formatCommentDate(comment.created_at) || "Date unavailable"}</p>
              <CommentText comment={comment} />
              {ownIds.has(comment.id) ? (
                <OwnCommentControls contributionId={contributionId} comment={comment} discussionOpen={discussionOpen} />
              ) : (
                <ReportForm commentId={comment.id} contributionId={contributionId} signedIn={signedIn} />
              )}
              {comments.some((reply) => reply.parent_comment_id === comment.id) ? (
                <ol className="mt-4 space-y-4 border-l-2 border-line pl-4 sm:ml-3 sm:pl-5" aria-label="Replies">
                  {comments
                    .filter((reply) => reply.parent_comment_id === comment.id)
                    .map((reply) => (
                      <li key={reply.id} className="min-w-0">
                        <p className="mb-2 text-xs text-slate">Community response · {formatCommentDate(reply.created_at) || "Date unavailable"}</p>
                        <CommentText comment={reply} />
                        {ownIds.has(reply.id) ? (
                          <OwnCommentControls contributionId={contributionId} comment={reply} discussionOpen={discussionOpen} />
                        ) : (
                          <ReportForm commentId={reply.id} contributionId={contributionId} signedIn={signedIn} />
                        )}
                      </li>
                    ))}
                </ol>
              ) : null}
              {discussionOpen && signedIn ? <CommentForm contributionId={contributionId} parentCommentId={comment.id} label="Reply to this comment" /> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-6 text-sm leading-6 text-slate">
          No comments yet. A thoughtful conversation can begin here.
        </p>
      )}

      <ReportForm contributionId={contributionId} signedIn={signedIn} />

      <div className={`fixed inset-x-0 bottom-0 z-20 border-t border-line bg-[#fbfaf7]/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden ${discussionInView ? "hidden" : ""}`}>
        <a
          href="#discussion-heading"
          className="inline-flex min-h-12 w-full items-center justify-center bg-navy px-4 text-sm font-medium text-ivory"
        >
          {discussionOpen ? "Open discussion" : "Read the closed discussion"}
        </a>
      </div>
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
    <form action={action} className="mt-4 min-w-0 space-y-3">
      <input type="hidden" name="contributionId" value={contributionId} />
      {parentCommentId ? <input type="hidden" name="parentCommentId" value={parentCommentId} /> : null}
      <label className="block min-w-0 text-sm font-medium text-navy">
        {label}
        <textarea
          name="body"
          required
          minLength={2}
          maxLength={5000}
          rows={parentCommentId ? 3 : 4}
          className="mt-2 min-h-28 w-full min-w-0 rounded-sm border border-line bg-[#fffefa] p-3 text-base font-normal text-ink focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
          placeholder={parentCommentId ? "Write a reply…" : "Write a comment…"}
        />
      </label>
      <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center justify-center bg-navy px-5 text-sm font-medium text-ivory transition hover:bg-teal disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? "Posting…" : parentCommentId ? "Post reply" : "Post comment"}
      </button>
      {message ? <p role="status" aria-live="polite" className="text-sm text-slate">{message}</p> : null}
    </form>
  );
}

function OwnCommentControls({
  contributionId,
  comment,
  discussionOpen,
}: {
  contributionId: string;
  comment: PublicComment;
  discussionOpen: boolean;
}) {
  const [message, action, pending] = useActionState(updatePerspectiveComment, "");
  return (
    <div className="mt-3 space-y-3">
      {discussionOpen ? (
        <details>
          <summary className="inline-flex min-h-8 cursor-pointer items-center text-xs text-slate underline decoration-gold underline-offset-4">
            Edit your response
          </summary>
          <form action={action} className="mt-3 max-w-lg space-y-3 rounded-sm border border-line bg-[#fbfaf7] p-3 sm:p-4">
            <input type="hidden" name="contributionId" value={contributionId} />
            <input type="hidden" name="commentId" value={comment.id} />
            <label className="block text-sm font-medium text-navy">
              Revised response
              <textarea
                name="body"
                required
                minLength={2}
                maxLength={5000}
                rows={4}
                defaultValue={comment.body}
                className="mt-2 w-full min-w-0 rounded-sm border border-line bg-white p-3 text-base font-normal text-ink"
              />
            </label>
            <p className="text-xs leading-relaxed text-slate">An edited published response returns to human review before it appears again.</p>
            <button type="submit" disabled={pending} className="min-h-10 border border-navy px-4 text-sm text-navy disabled:opacity-60">
              {pending ? "Saving…" : "Save and send for review"}
            </button>
            {message ? <p role="status" aria-live="polite" className="text-sm text-slate">{message}</p> : null}
          </form>
        </details>
      ) : (
        <p className="text-xs text-slate">This discussion is closed, so published responses cannot be edited.</p>
      )}
      <form action={deletePerspectiveComment} className="space-y-2">
        <input type="hidden" name="contributionId" value={contributionId} />
        <input type="hidden" name="commentId" value={comment.id} />
        <label className="flex items-start gap-2 text-xs text-slate">
          <input type="checkbox" name="confirm" value="yes" required className="mt-0.5" />
          <span>Delete my response. This cannot be undone.</span>
        </label>
        <button type="submit" className="min-h-10 border border-navy px-4 text-sm text-navy">Delete my response</button>
      </form>
    </div>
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
      <summary className="inline-flex min-h-8 cursor-pointer items-center text-xs text-slate underline decoration-gold underline-offset-4">
        {commentId ? "Report this comment" : "Report this perspective"}
      </summary>
      <form action={action} className="mt-3 max-w-lg space-y-3 rounded-sm border border-line bg-[#fbfaf7] p-3 sm:p-4">
        <input type="hidden" name="contributionId" value={commentId ? "" : contributionId} />
        {commentId ? <input type="hidden" name="commentId" value={commentId} /> : null}
        <label className="block text-sm font-medium text-navy">
          Reason
          <select name="reason" required defaultValue="other" className="mt-2 min-h-11 w-full border border-line bg-white px-3 font-normal">
            {REPORT_REASONS.map((reason) => (
              <option key={reason} value={reason}>{REPORT_REASON_LABELS[reason]}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-navy">
          Context (optional)
          <textarea name="details" maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3 font-normal" />
        </label>
        <button type="submit" disabled={pending} className="min-h-10 border border-navy px-4 text-sm text-navy disabled:opacity-60">
          {pending ? "Sending…" : "Send private report"}
        </button>
        {message ? <p role="status" aria-live="polite" className="text-sm text-slate">{message}</p> : null}
      </form>
    </details>
  );
}
