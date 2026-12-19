import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ProposalEditor } from "@/components/proposal-editor";
import { appealPerspectiveModeration } from "@/lib/perspectives/lifecycle-actions";
import { submitOwnProposal, transitionOwnProposal, unpublishOwnProposal } from "@/lib/perspectives/proposal-actions";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Manage proposal" };

const statusLabels: Record<string, string> = {
  exploring: "Exploring",
  discussing: "Discussing",
  researching: "Researching",
  testing: "Testing",
  concluded: "Concluded",
  archived: "Archived",
};

const ownerTransitions: Record<string, string[]> = {
  exploring: ["discussing", "researching", "archived"],
  discussing: ["researching", "testing", "concluded", "archived"],
  researching: ["discussing", "testing", "concluded", "archived"],
  testing: ["researching", "concluded", "archived"],
  concluded: ["archived"],
  archived: [],
};

export default function ManageProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <Link href="/archive/contributions" className="text-sm text-navy underline decoration-gold underline-offset-4">← My Contributions</Link>
      <Suspense fallback={<p className="mt-8 text-sm text-slate">Loading proposal…</p>}>
        <ManageProposalContent params={params} searchParams={searchParams}/>
      </Suspense>
    </main>
  );
}

async function ManageProposalContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const user = await currentUser();
  const { id } = await params;
  if (!user) redirect("/account/sign-in?next=/archive/contributions/proposal/" + id);
  const { saved, error } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p className="mt-8 text-sm text-slate">The proposal service is unavailable. Please try again shortly.</p>;

  const { data: own } = await supabase.from("own_perspective_contributions").select("id,contribution_type,title,topic,visibility,moderation_status,public_display_name").eq("id", id).maybeSingle();
  if (!own || own.contribution_type !== "proposal") notFound();

  const { data: proposal, error: proposalError } = await supabase
    .from("perspective_proposal_details")
    .select("problem,proposed_approach,intended_beneficiaries,tradeoffs_and_risks,evidence_references,feedback_requested,lifecycle_status")
    .eq("contribution_id", id)
    .maybeSingle();
  if (proposalError || !proposal) return <p className="mt-8 text-sm text-slate">The proposal details could not be loaded. Please try again shortly.</p>;

  const restricted = own.moderation_status === "hidden" || own.moderation_status === "removed";
  const notice = saved === "private"
    ? "Your private proposal draft is saved. It is not visible to other people."
    : saved === "pending-review"
      ? "Your proposal has been submitted for human review. It will not appear publicly until approved."
      : saved === "stage"
        ? "Proposal stage updated. This is a self-reported status, not an assessment by ZAKYRON."
        : null;
  const errorNotice = error === "confirm-public"
    ? "Confirm the public submission notice before submitting."
    : error === "not-submitted"
      ? "The proposal could not be submitted for review."
      : error === "not-saved"
        ? "The proposal change could not be saved."
        : error === "unavailable"
          ? "The proposal service is unavailable. Please try again shortly."
          : null;

  return (
    <>
      <p className="mt-8 text-xs uppercase tracking-wider text-gold-deep">Proposal · {own.visibility === "private" ? "Only me" : "Public submission"} · {own.moderation_status.replaceAll("_", " ")}</p>
      <h1 className="mt-3 text-3xl text-navy">{own.title}</h1>
      <p className="mt-3 text-sm text-slate">Theme: {own.topic}. Stage: {statusLabels[proposal.lifecycle_status] ?? "In development"}.</p>
      {notice ? <p role="status" className="mt-6 border border-line p-4 text-sm text-navy">{notice}</p> : null}
      {errorNotice ? <p role="alert" className="mt-6 border border-line p-4 text-sm text-navy">{errorNotice}</p> : null}
      {own.visibility === "public" && own.moderation_status === "published" ? (
        <p className="mt-4 text-sm"><Link href={"/perspectives/proposals/" + id} className="text-navy underline">View the public proposal</Link></p>
      ) : (
        <p className="mt-4 text-sm text-slate">This proposal is not listed on public pages.</p>
      )}

      {restricted ? (
        <section className="mt-8 border border-line p-5">
          <h2 className="text-xl text-navy">Request a moderation appeal</h2>
          <p className="mt-2 text-sm text-slate">This proposal is restricted. You can ask for a separate moderator to review the decision.</p>
          <form action={appealPerspectiveModeration} className="mt-5 space-y-3">
            <input type="hidden" name="id" value={own.id}/>
            <label className="block text-sm text-navy">Why should this decision be reconsidered?
              <textarea name="reason" required minLength={20} maxLength={3000} rows={6} className="mt-2 w-full border border-line p-3"/>
            </label>
            <button className="min-h-11 bg-navy px-5 text-sm text-ivory">Submit appeal</button>
          </form>
        </section>
      ) : (
        <ProposalEditor
          proposalId={own.id}
          title={own.title}
          topic={own.topic}
          displayName={own.public_display_name ?? ""}
          problem={proposal.problem}
          approach={proposal.proposed_approach}
          beneficiaries={proposal.intended_beneficiaries ?? ""}
          tradeoffs={proposal.tradeoffs_and_risks ?? ""}
          evidence={proposal.evidence_references ?? ""}
          feedback={proposal.feedback_requested ?? ""}
          isPublic={own.visibility === "public"}
        />
      )}

      {!restricted ? (
        <section className="mt-12 border border-line p-5">
          <h2 className="text-lg text-navy">Update proposal stage</h2>
          <p className="mt-2 text-sm text-slate">Choose the stage that best describes where your work is. This is a self-reported status, not an assessment by ZAKYRON.</p>
          <form action={transitionOwnProposal} className="mt-4 flex flex-wrap items-end gap-3">
            <input type="hidden" name="proposalId" value={own.id}/>
            <label className="min-w-48 flex-1 text-sm text-navy">Stage<select name="status" defaultValue={proposal.lifecycle_status} className="mt-2 min-h-11 w-full border border-line bg-white px-3">{[proposal.lifecycle_status, ...(ownerTransitions[proposal.lifecycle_status] ?? [])].filter((value, index, list) => list.indexOf(value) === index).map((value) => <option key={value} value={value}>{statusLabels[value] ?? value}</option>)}</select></label>
            <button type="submit" className="min-h-11 bg-navy px-5 text-sm text-ivory">Save stage</button>
          </form>
        </section>
      ) : null}

      {own.visibility === "private" && !restricted ? (
        <section className="mt-8 border border-line p-5">
          <h2 className="text-lg text-navy">Submit for public review</h2>
          <p className="mt-2 text-sm text-slate">A person must approve the proposal before it appears publicly. Publication does not grant research permission or institutional endorsement.</p>
          <form action={submitOwnProposal} className="mt-4 space-y-3">
            <input type="hidden" name="proposalId" value={own.id}/>
            <label className="block text-sm text-navy">Public display name<input name="displayName" maxLength={120} defaultValue={own.public_display_name ?? ""} className="mt-2 min-h-12 w-full border border-line bg-white px-3"/></label>
            <label className="flex items-start gap-3 text-sm leading-relaxed"><input type="checkbox" name="confirmPublic" value="yes" className="mt-1"/><span>I understand that a public proposal may be viewed and discussed by others after approval.</span></label>
            <button className="min-h-11 bg-navy px-5 text-sm text-ivory">Submit for review</button>
          </form>
        </section>
      ) : null}

      {own.visibility === "public" && ["pending_review", "published", "returned"].includes(own.moderation_status) ? (
        <form action={unpublishOwnProposal} className="mt-8 border-t border-line pt-6">
          <input type="hidden" name="proposalId" value={own.id}/>
          <h2 className="text-lg text-navy">Make this proposal private</h2>
          <p className="mt-2 text-sm text-slate">It will be removed from public directories and collections immediately.</p>
          <button className="mt-3 min-h-10 border border-line px-4 text-sm text-navy">Unpublish and make private</button>
        </form>
      ) : null}
    </>
  );
}
