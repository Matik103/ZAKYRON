import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";
import { PerspectiveDiscussion } from "@/components/perspective-discussion";
import { transitionOwnProposal } from "@/lib/perspectives/proposal-actions";

export const metadata: Metadata = { title: "Proposal" };

const statusLabels: Record<string, string> = {
  exploring: "Exploring",
  discussing: "Discussing",
  researching: "Researching",
  testing: "Testing",
  concluded: "Concluded",
  archived: "Archived",
};

export default function ProposalDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ updated?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <Link href="/perspectives/proposals" className="text-sm text-navy underline decoration-gold underline-offset-4">← Proposals</Link>
      <Suspense fallback={<p className="mt-10 text-sm text-slate">Loading proposal…</p>}>
        <ProposalContent params={params} searchParams={searchParams}/>
      </Suspense>
    </main>
  );
}

async function ProposalContent({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ updated?: string }>;
}) {
  const { id } = await params;
  const { updated } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p className="mt-10 text-sm text-slate">This proposal could not be loaded. Please try again shortly.</p>;

  const { data: contribution, error } = await supabase
    .from("perspective_contributions")
    .select("id,title,topic,body,public_display_name,published_at")
    .eq("id", id)
    .eq("contribution_type", "proposal")
    .eq("visibility", "public")
    .eq("moderation_status", "published")
    .maybeSingle();
  if (error) return <p className="mt-10 text-sm text-slate">This proposal could not be loaded. Please try again shortly.</p>;
  if (!contribution) notFound();

  const { data: proposal, error: proposalError } = await supabase
    .from("perspective_proposal_details")
    .select("problem,proposed_approach,intended_beneficiaries,tradeoffs_and_risks,evidence_references,feedback_requested,lifecycle_status")
    .eq("contribution_id", id)
    .maybeSingle();
  if (proposalError || !proposal) return <p className="mt-10 text-sm text-slate">The proposal details are temporarily unavailable.</p>;

  const user = await currentUser();
  const { data: own } = user
    ? await supabase.from("own_perspective_contributions").select("id").eq("id", id).maybeSingle()
    : { data: null };
  const isOwner = Boolean(own?.id);

  return (
    <>
      <p className="mt-10 text-xs uppercase tracking-wider text-gold-deep">{contribution.topic} · {statusLabels[proposal.lifecycle_status] ?? "In development"}</p>
      <h1 className="mt-3 text-4xl text-navy">{contribution.title}</h1>
      <p className="mt-4 text-sm text-slate">Submitted by {contribution.public_display_name || "A ZAKYRON contributor"}</p>
      <p className="mt-6 text-sm leading-relaxed text-slate">This is a contributor-submitted proposal. Its presence here does not mean ZAKYRON endorses it, that it has been independently validated, or that people agree with it.</p>
      {updated ? <p role="status" className="mt-6 border border-line p-4 text-sm">Proposal stage updated.</p> : null}
      <section className="mt-10 space-y-8 border-t border-line pt-8">
        <ProposalSection title="The problem or opportunity" value={proposal.problem}/>
        <ProposalSection title="Proposed approach" value={proposal.proposed_approach}/>
        <ProposalSection title="Who may benefit" value={proposal.intended_beneficiaries}/>
        <ProposalSection title="Trade-offs, risks, and open questions" value={proposal.tradeoffs_and_risks}/>
        <ProposalSection title="Evidence and references" value={proposal.evidence_references}/>
        <ProposalSection title="Feedback requested" value={proposal.feedback_requested}/>
      </section>
      {isOwner ? (
        <section className="mt-12 border border-line p-5">
          <h2 className="text-lg text-navy">Update proposal stage</h2>
          <p className="mt-2 text-sm text-slate">Choose the stage that best describes where your work is. This is a self-reported status, not an assessment by ZAKYRON.</p>
          <form action={transitionOwnProposal} className="mt-4 flex flex-wrap items-end gap-3">
            <input type="hidden" name="proposalId" value={id}/>
            <label className="min-w-48 flex-1 text-sm text-navy">Stage<select name="status" defaultValue={proposal.lifecycle_status} className="mt-2 min-h-11 w-full border border-line bg-white px-3">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <button type="submit" className="min-h-11 bg-navy px-5 text-sm text-ivory">Save stage</button>
          </form>
        </section>
      ) : null}
      <p className="mt-12 border-t border-line pt-6 text-sm text-slate">Discussion is available below. Please challenge ideas with care and respect the people participating.</p>
      <PerspectiveDiscussion perspectiveId={id}/>
    </>
  );
}

function ProposalSection({ title, value }: { title: string; value: string | null }) {
  if (!value?.trim()) return null;
  return <section><h2 className="text-xl text-navy">{title}</h2><p className="mt-3 whitespace-pre-wrap text-base leading-8 text-ink">{value}</p></section>;
}
