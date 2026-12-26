import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { PerspectiveComposer } from "@/components/perspective-composer";
import { ProposalDetailsView, type ProposalDetailsRecord } from "@/components/proposal-details";
import { ArchiveMediaList } from "@/components/archive-media-list";
import {
  deletePerspective,
  unpublishPerspective,
} from "@/lib/perspectives/actions";
import { contributionStatusLabel } from "@/lib/perspectives/status";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";
import { AppealForm } from "@/components/perspective-appeal-form";

export const metadata: Metadata = { title: "Manage contribution" };

export default function ContributionManagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; error?: string; proposal?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-sm text-slate">Loading contribution…</p>}>
      <ContributionManageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ContributionManageContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; error?: string; proposal?: string }>;
}) {
  const user = await currentUser();
  const { id } = await params;
  if (!user) redirect(`/account/sign-in?next=/archive/contributions/${id}`);
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();
  const { data } = await supabase
    .from("perspective_contributions")
    .select("id,contribution_type,title,body,topic,visibility,moderation_status,programme_key,subcategory_key,public_display_name,human_authorship_attested,moderation_reason,source_note,evidence_kind,geographic_context,references_note,rights_note,uncertainty_note,institutional_context,time_horizon,updated_at")
    .eq("id", id)
    .eq("owner_user_id", user.id)
    .maybeSingle();
  if (!data) notFound();
  const notices = await searchParams;
  const { data: history } = await supabase
    .from("perspective_moderation_events")
    .select("id,decision,reason,created_at")
    .eq("contribution_id", id)
    .order("created_at", { ascending: false });
  const { data: appeals } = await supabase
    .from("perspective_appeals")
    .select("id,status,reason,review_reason,created_at")
    .eq("contribution_id", id)
    .order("created_at", { ascending: false });
  const canAppeal = ["returned", "hidden", "removed"].includes(data.moderation_status) && !appeals?.some((item) => item.status === "open");
  const { data: proposal } = data.contribution_type === "proposal"
    ? await supabase
        .from("perspective_proposal_details")
        .select("problem,proposed_approach,intended_beneficiaries,tradeoffs_and_risks,evidence_references,feedback_requested,lifecycle_status,testing_evidence")
        .eq("contribution_id", id)
        .maybeSingle()
    : { data: null };

  return (
    <main>
      <Link href="/archive/contributions" className="text-sm text-navy underline decoration-gold underline-offset-4">
        ← My Contributions
      </Link>
      <h1 className="mt-4 text-4xl text-navy">{data.title}</h1>
      <p className="mt-3 text-sm text-slate">{contributionStatusLabel(data.visibility, data.moderation_status, data.human_authorship_attested)}</p>
      {data.moderation_reason ? <p className="mt-2 text-sm">Latest review note: {data.moderation_reason}</p> : null}
      {notices.notice === "submitted" ? <p role="status" className="mt-3 text-sm">Submitted for human review. It will not appear publicly until approved.</p> : null}
      {notices.notice === "saved" ? <p role="status" className="mt-3 text-sm">Your private draft has been saved.</p> : null}
      {notices.notice && notices.notice !== "submitted" && notices.notice !== "saved" ? <p role="status" className="mt-3 text-sm">The contribution record was updated.</p> : null}
      {notices.error ? <p role="alert" className="mt-3 text-sm">That change could not be completed.</p> : null}
      {notices.proposal === "updated" ? <p role="status" className="mt-3 text-sm">The proposal stage was recorded.</p> : null}
      {notices.proposal === "not-updated" ? <p role="alert" className="mt-3 text-sm">The proposal stage could not be changed.</p> : null}

      <ArchiveMediaList parentType="perspective_contribution" parentId={data.id} title="Private supporting media" />

      {data.moderation_status === "published" ? (
        <form action={unpublishPerspective} className="mt-6">
          <input type="hidden" name="id" value={data.id} />
          <button className="min-h-11 border border-navy px-4 text-sm text-navy">Unpublish and return to private draft</button>
        </form>
      ) : (
        <PerspectiveComposer
          key={`${data.id}:${data.visibility}:${data.moderation_status}:${data.updated_at}`}
          defaults={{
            id: data.id,
            type: data.contribution_type,
            title: data.title,
            body: data.body,
            topic: data.topic,
            programme: data.programme_key || "human_voice",
            subcategory: data.subcategory_key || undefined,
            visibility: data.visibility,
            displayName: data.public_display_name || "",
            sourceNote: data.source_note,
            evidenceKind: data.evidence_kind,
            geographicContext: data.geographic_context,
            referencesNote: data.references_note,
            rightsNote: data.rights_note,
            uncertaintyNote: data.uncertainty_note,
            institutionalContext: data.institutional_context,
            timeHorizon: data.time_horizon,
            proposalProblem: proposal?.problem,
            proposalApproach: proposal?.proposed_approach,
            proposalBeneficiaries: proposal?.intended_beneficiaries,
            proposalTradeoffs: proposal?.tradeoffs_and_risks,
            proposalEvidence: proposal?.evidence_references,
            proposalFeedback: proposal?.feedback_requested,
          }}
        />
      )}

      {proposal ? (
        <ProposalDetailsView
          details={proposal as ProposalDetailsRecord}
          contributionId={data.id}
          canTransition
          returnTo={`/archive/contributions/${data.id}`}
        />
      ) : null}

      {canAppeal ? <AppealForm contributionId={data.id} /> : null}

      <section className="mt-10">
        <h2 className="text-2xl text-navy">Moderation history</h2>
        {history?.length ? (
          <ol className="mt-4 divide-y divide-line border-y border-line">
            {history.map((event) => (
              <li key={event.id} className="py-3 text-sm">
                <p className="text-navy">{event.decision}</p>
                <p className="mt-1 text-slate">{event.reason}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-slate">No moderation decisions have been recorded for this contribution.</p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-2xl text-navy">Appeals</h2>
        {appeals?.length ? (
          <ul className="mt-4 space-y-3">
            {appeals.map((appeal) => (
              <li key={appeal.id} className="border border-line p-4 text-sm">
                <p className="text-navy">{appeal.status}</p>
                <p className="mt-1">{appeal.reason}</p>
                {appeal.review_reason ? <p className="mt-1 text-slate">Second review: {appeal.review_reason}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate">No appeals have been submitted.</p>
        )}
      </section>

      <form action={deletePerspective} className="mt-10 space-y-3">
        <input type="hidden" name="id" value={data.id} />
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="confirm" value="yes" required className="mt-1" />
          <span>I understand this permanently deletes the contribution and its private attachments.</span>
        </label>
        <button className="min-h-11 border border-navy px-4 text-sm text-navy">Delete this contribution</button>
      </form>
    </main>
  );
}
