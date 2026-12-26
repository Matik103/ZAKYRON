import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PerspectiveDiscussion } from "@/components/perspective-discussion";
import { ProposalDetailsView, type ProposalDetailsRecord } from "@/components/proposal-details";
import { PublishedPerspectiveMediaList } from "@/components/published-perspective-media";
import { setPerspectiveDiscussionStatus } from "@/lib/perspectives/actions";
import { loadPublishedPerspectiveMedia } from "@/lib/perspectives/published-media";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";
import { programmeFor, subcategoryLabel } from "@/lib/programmes/taxonomy";

export const metadata: Metadata = {
  title: "Human Perspective",
  description: "Read a considered human perspective and join its discussion.",
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ discussion?: string; comment?: string; proposal?: string }>;
};

const notices: Record<string, string> = {
  closed: "Discussion is now closed. Existing responses remain available to read.",
  reopened: "Discussion has been reopened.",
  "not-updated": "The discussion setting could not be changed. Refresh and try again.",
  unavailable: "Discussion controls are temporarily unavailable.",
};

const commentNotices: Record<string, string> = {
  deleted: "Your response was deleted.",
  "not-deleted": "The response could not be deleted. You can delete only your own responses.",
  "confirm-delete": "Confirm deletion before removing your response.",
  unavailable: "Comment controls are temporarily unavailable.",
};

const proposalNotices: Record<string, string> = {
  updated: "The proposal stage was recorded.",
  "not-updated": "The proposal stage could not be changed. Check the allowed next stage and any testing evidence.",
  unavailable: "Proposal stage controls are temporarily unavailable.",
};

export default async function PerspectiveDetail({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { discussion: noticeKey, comment: commentNotice, proposal: proposalNotice } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data, error } = await supabase
    .from("perspective_contributions")
    .select("id,contribution_type,title,body,topic,programme_key,subcategory_key,public_display_name,published_at")
    .eq("id", id)
    .eq("visibility", "public")
    .eq("moderation_status", "published")
    .maybeSingle();

  if (error || !data) notFound();

  const [user, commentsResult, mediaByContribution, discussionStatusResult] = await Promise.all([
    currentUser(),
    supabase
      .from("perspective_comments")
      .select("id,parent_comment_id,body,created_at")
      .eq("contribution_id", id)
      .eq("moderation_status", "published")
      .order("created_at", { ascending: true })
      .limit(200),
    loadPublishedPerspectiveMedia([id]),
    supabase
      .from("perspective_contributions")
      .select("discussion_status")
      .eq("id", id)
      .eq("visibility", "public")
      .eq("moderation_status", "published")
      .maybeSingle(),
  ]);

  const ownRecord = user
    ? await supabase
        .from("perspective_contributions")
        .select("id")
        .eq("id", id)
        .eq("owner_user_id", user.id)
        .maybeSingle()
    : { data: null, error: null };

  const canManageDiscussion = Boolean(ownRecord.data);
  const discussionOpen = discussionStatusResult.data?.discussion_status !== "closed";
  const ownCommentsResult = user
    ? await supabase.rpc("own_perspective_comments", { p_contribution_id: id })
    : { data: [] as Array<{
        id: string;
        parent_comment_id: string | null;
        body: string;
        created_at: string;
        moderation_status: string;
      }>, error: null };
  const ownComments = (ownCommentsResult.data ?? []) as Array<{
    id: string;
    parent_comment_id: string | null;
    body: string;
    created_at: string;
    moderation_status: string;
  }>;
  const proposalResult = data.contribution_type === "proposal"
    ? await supabase
        .from("perspective_proposal_details")
        .select("problem,proposed_approach,intended_beneficiaries,tradeoffs_and_risks,evidence_references,feedback_requested,lifecycle_status,testing_evidence")
        .eq("contribution_id", id)
        .maybeSingle()
    : { data: null, error: null };
  const ownCommentIds = ownComments.map((comment) => comment.id);
  const pendingOwnComments = ownComments
    .filter((comment) => comment.moderation_status === "pending_review")
    .map((comment) => ({
      id: comment.id,
      parent_comment_id: comment.parent_comment_id,
      body: comment.body,
      created_at: comment.created_at,
      pending: true,
    }));
  const programmeLabel = programmeFor(data.programme_key)?.label;
  const areaLabel = subcategoryLabel(data.programme_key, data.subcategory_key);
  const publishedDate = data.published_at
    ? new Intl.DateTimeFormat("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(data.published_at))
    : null;
  const media = mediaByContribution.get(id) ?? [];

  const programme = programmeFor(data.programme_key);
  const areaHref = programme && data.subcategory_key
    ? `/programmes/${programme.slug}/${data.subcategory_key}`
    : "/perspectives";

  const typeLabel = data.contribution_type.charAt(0).toUpperCase() + data.contribution_type.slice(1);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 sm:py-12 lg:pb-16">
      <nav aria-label="Perspective location" className="flex flex-col gap-1 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
        <Link href="/perspectives" className="text-navy underline decoration-gold underline-offset-4">
          Human Perspectives
        </Link>
        {programme && data.subcategory_key ? (
          <Link href={areaHref} className="text-navy underline decoration-gold underline-offset-4 sm:before:mr-2 sm:before:text-slate sm:before:content-['/'] sm:before:no-underline">
            {areaLabel || programme.label}
          </Link>
        ) : null}
      </nav>

      <div className="mt-6 grid gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(19rem,0.8fr)] lg:items-start lg:gap-10">
        <div className="min-w-0">
          <article className="overflow-hidden rounded-sm border border-line bg-white">
            <header className="px-5 pb-5 pt-6 sm:px-8 sm:pb-6 sm:pt-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-deep">
                    {programmeLabel || "Human Perspectives"}
                  </p>
                  {areaLabel ? <p className="mt-1 text-sm leading-6 text-slate">{areaLabel}</p> : null}
                </div>
                <span className="w-fit shrink-0 border border-line px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-slate">
                  {typeLabel}
                </span>
              </div>
              <h1 className="mt-5 break-words text-[1.85rem] leading-[1.15] text-navy sm:text-4xl">{data.title}</h1>
              <p className="mt-4 text-sm leading-6 text-slate">
                Shared by {data.public_display_name || "a ZAKYRON contributor"}
                {publishedDate ? (
                  <>
                    {" · "}
                    <time className="whitespace-nowrap" dateTime={data.published_at ?? undefined}>{publishedDate}</time>
                  </>
                ) : null}
                {data.topic ? ` · ${data.topic}` : ""}
              </p>
            </header>

            <div className="border-t border-line px-5 py-6 sm:px-8 sm:py-8">
              <div className="whitespace-pre-wrap break-words text-[1.0625rem] leading-8 text-ink">{data.body}</div>
              {proposalResult.data ? (
                <ProposalDetailsView
                  details={proposalResult.data as ProposalDetailsRecord}
                  contributionId={id}
                  canTransition={canManageDiscussion}
                  returnTo={`/perspectives/${id}`}
                />
              ) : data.contribution_type === "proposal" ? (
                <p className="mt-8 text-sm leading-relaxed text-slate">
                  This is a contributor-submitted proposal. Publication does not mean ZAKYRON endorses the views expressed.
                </p>
              ) : null}

              {media.length ? <PublishedPerspectiveMediaList items={media} stacked showCaption={false} /> : null}
            </div>
          </article>

          {noticeKey && notices[noticeKey] && !canManageDiscussion ? (
            <p role="status" className="mt-5 border border-line bg-white p-4 text-sm text-navy">{notices[noticeKey]}</p>
          ) : null}
          {commentNotice && commentNotices[commentNotice] ? (
            <p role="status" className="mt-5 border border-line bg-white p-4 text-sm text-navy">{commentNotices[commentNotice]}</p>
          ) : null}
          {proposalNotice && proposalNotices[proposalNotice] ? (
            <p role="status" className="mt-5 border border-line bg-white p-4 text-sm text-navy">{proposalNotices[proposalNotice]}</p>
          ) : null}
        </div>

        <aside className="min-w-0 lg:sticky lg:top-6">
          {canManageDiscussion ? (
            <section className="mb-4 rounded-sm border border-line bg-white px-4 py-4 sm:px-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-navy">Discussion settings</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate">
                    {discussionOpen ? "Signed-in members can post comments while this discussion is open." : "New comments are paused. Existing comments remain visible."}
                  </p>
                </div>
                <form action={setPerspectiveDiscussionStatus}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="status" value={discussionOpen ? "closed" : "open"} />
                  <button type="submit" className="inline-flex min-h-11 items-center justify-center border border-navy px-4 text-sm font-medium text-navy transition hover:bg-navy hover:text-ivory">
                    {discussionOpen ? "Close discussion" : "Reopen discussion"}
                  </button>
                </form>
              </div>
              {noticeKey && notices[noticeKey] ? (
                <p role="status" className="mt-4 border border-line bg-[#fbfaf7] p-3 text-sm text-navy">{notices[noticeKey]}</p>
              ) : null}
            </section>
          ) : null}
          {commentsResult.error ? (
            <p role="alert" className="border border-line bg-white p-5 text-sm text-slate">
              The perspective is available, but its discussion could not be loaded right now.
            </p>
          ) : (
            <PerspectiveDiscussion
              contributionId={id}
              comments={commentsResult.data ?? []}
              ownCommentIds={ownCommentIds}
              pendingOwnComments={pendingOwnComments}
              signedIn={Boolean(user)}
              discussionOpen={discussionOpen}
              panel
            />
          )}
        </aside>
      </div>

      <p className="mt-10 max-w-3xl text-xs leading-6 text-slate">
        Contributor-submitted. Publication does not mean ZAKYRON endorses these views or grants permission for research use.
        {data.contribution_type === "proposal" ? " A proposal remains contributor-submitted at every stage, including Testing." : ""}
      </p>
    </main>
  );
}
