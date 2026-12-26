import { allowedProposalStages, proposalStageLabel, PROPOSAL_STAGE_LABELS } from "@/lib/perspectives/input";
import { transitionPerspectiveProposal } from "@/lib/perspectives/actions";

export type ProposalDetailsRecord = {
  problem: string;
  proposed_approach: string;
  intended_beneficiaries: string | null;
  tradeoffs_and_risks: string | null;
  evidence_references: string | null;
  feedback_requested: string | null;
  lifecycle_status: string;
  testing_evidence: string | null;
};

export function ProposalDetailsView({
  details,
  contributionId,
  canTransition = false,
  returnTo,
  moderator = false,
}: {
  details: ProposalDetailsRecord;
  contributionId: string;
  canTransition?: boolean;
  returnTo: string;
  moderator?: boolean;
}) {
  const nextStages = allowedProposalStages(details.lifecycle_status, moderator);
  return (
    <section className="mt-8 space-y-5 border-t border-line pt-6" aria-labelledby="proposal-structure-heading">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-deep">Contributor-submitted proposal</p>
        <h2 id="proposal-structure-heading" className="mt-2 text-2xl text-navy">Structured proposal</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate">
          This proposal is labelled as contributor-submitted. Publication does not mean ZAKYRON endorses the approach,
          claims a result, or treats later discussion as consensus.
        </p>
        <p className="mt-3 text-sm text-navy">Current stage: {proposalStageLabel(details.lifecycle_status)}</p>
      </div>
      <ProposalField title="Problem or opportunity" value={details.problem} />
      <ProposalField title="Proposed approach" value={details.proposed_approach} />
      <ProposalField title="Intended beneficiaries" value={details.intended_beneficiaries} />
      <ProposalField title="Risks and trade-offs" value={details.tradeoffs_and_risks} />
      <ProposalField title="Evidence and references" value={details.evidence_references} />
      <ProposalField title="Feedback requested" value={details.feedback_requested} />
      {details.lifecycle_status === "testing" || details.testing_evidence ? (
        <ProposalField title="Testing evidence supplied by the contributor" value={details.testing_evidence} />
      ) : null}

      {canTransition && nextStages.length ? (
        <form action={transitionPerspectiveProposal} className="rounded-sm border border-line bg-[#fbfaf7] p-4 sm:p-5">
          <input type="hidden" name="id" value={contributionId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <h3 className="text-sm font-semibold text-navy">Update the proposal stage</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate">
            Stages move in order. A claim of real-world testing needs evidence or a description. No stage implies a proven outcome.
          </p>
          <label className="mt-4 block text-sm font-medium text-navy">
            Next stage
            <select name="status" required className="mt-2 min-h-11 w-full border border-line bg-white px-3 font-normal">
              {nextStages.map((stage) => (
                <option key={stage} value={stage}>{PROPOSAL_STAGE_LABELS[stage]}</option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm font-medium text-navy">
            Testing evidence, if moving to Testing
            <textarea name="evidence" maxLength={4000} rows={3} className="mt-2 w-full border border-line bg-white p-3 font-normal" />
          </label>
          <button type="submit" className="mt-4 inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">
            Record stage change
          </button>
        </form>
      ) : null}
    </section>
  );
}

function ProposalField({ title, value }: { title: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold text-navy">{title}</h3>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-ink">{value}</p>
    </div>
  );
}
