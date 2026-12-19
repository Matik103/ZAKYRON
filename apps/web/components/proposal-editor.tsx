"use client";

import { useActionState } from "react";
import { updateStructuredProposal } from "@/lib/perspectives/proposal-actions";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink";
const topics = [
  "Human dignity and rights", "Society and governance", "Education and learning",
  "Health and wellbeing", "Work and economic life", "Family and relationships",
  "Culture and identity", "Science and technology", "Environment and future generations",
  "Philosophy and meaning", "Peace and conflict", "Community and belonging",
];

export function ProposalEditor({
  proposalId,
  title,
  topic,
  displayName,
  problem,
  approach,
  beneficiaries,
  tradeoffs,
  evidence,
  feedback,
  isPublic,
}: {
  proposalId: string;
  title: string;
  topic: string;
  displayName: string;
  problem: string;
  approach: string;
  beneficiaries: string;
  tradeoffs: string;
  evidence: string;
  feedback: string;
  isPublic: boolean;
}) {
  const [message, action, pending] = useActionState(updateStructuredProposal, "");
  return (
    <form action={action} className="mt-8 space-y-5 border-t border-line pt-8">
      <input type="hidden" name="proposalId" value={proposalId}/>
      <div>
        <h2 className="text-2xl text-navy">Edit proposal</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">Update the structured proposal fields. Lifecycle stage is managed separately and is not a ZAKYRON assessment.</p>
      </div>
      {isPublic ? <p className="border border-line p-4 text-sm text-slate">Saving an edit will immediately remove the current version from public view and return the revised proposal to human review.</p> : null}
      <label className="block text-sm text-navy">Proposal title<input name="title" required minLength={3} maxLength={180} defaultValue={title} className={field}/></label>
      <label className="block text-sm text-navy">Theme<select name="topic" defaultValue={topic} className={field}>{topics.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label className="block text-sm text-navy">1. What problem or opportunity are you addressing?<textarea name="problem" required minLength={20} maxLength={6000} rows={5} defaultValue={problem} className="mt-2 w-full border border-line bg-white p-3 text-ink"/></label>
      <label className="block text-sm text-navy">2. What approach are you proposing?<textarea name="approach" required minLength={20} maxLength={8000} rows={6} defaultValue={approach} className="mt-2 w-full border border-line bg-white p-3 text-ink"/></label>
      <label className="block text-sm text-navy">3. Who may benefit?<textarea name="beneficiaries" maxLength={4000} rows={3} defaultValue={beneficiaries} className="mt-2 w-full border border-line bg-white p-3 text-ink"/></label>
      <label className="block text-sm text-navy">4. What trade-offs, risks, or unanswered questions should be considered?<textarea name="tradeoffs" maxLength={5000} rows={4} defaultValue={tradeoffs} className="mt-2 w-full border border-line bg-white p-3 text-ink"/></label>
      <label className="block text-sm text-navy">5. Evidence or references (optional)<textarea name="evidence" maxLength={4000} rows={3} defaultValue={evidence} className="mt-2 w-full border border-line bg-white p-3 text-ink"/></label>
      <label className="block text-sm text-navy">6. What feedback would be most useful?<textarea name="feedback" maxLength={2000} rows={3} defaultValue={feedback} className="mt-2 w-full border border-line bg-white p-3 text-ink"/></label>
      <label className="block text-sm text-navy">Public display name<input name="displayName" maxLength={120} defaultValue={displayName} className={field} placeholder="A name or pseudonym"/></label>
      <button type="submit" disabled={pending} className="min-h-12 bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Saving changes…" : "Save proposal changes"}</button>
      {message ? <p role="status" className="border border-line p-4 text-sm text-navy">{message}</p> : null}
    </form>
  );
}
