"use client";

import { useActionState } from "react";
import { createStructuredProposal } from "@/lib/perspectives/proposal-actions";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink";
const topics = [
  "Human dignity and rights", "Society and governance", "Education and learning",
  "Health and wellbeing", "Work and economic life", "Family and relationships",
  "Culture and identity", "Science and technology", "Environment and future generations",
  "Philosophy and meaning", "Peace and conflict", "Community and belonging",
];

export function ProposalComposer() {
  const [message, action, pending] = useActionState(createStructuredProposal, "");
  return (
    <form action={action} className="mt-8 space-y-5 border-t border-line pt-8">
      <div>
        <p className="text-xs uppercase tracking-[0.14em] text-gold-deep">Human Perspectives</p>
        <h2 className="mt-2 text-2xl text-navy">Develop a proposal</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">Describe a problem and a possible response. A proposal is a contributor-submitted idea, not a ZAKYRON endorsement or a claim that agreement has been reached.</p>
      </div>
      <label className="block text-sm text-navy">Proposal title<input name="title" required minLength={3} maxLength={180} className={field}/></label>
      <label className="block text-sm text-navy">Theme<select name="topic" className={field}>{topics.map((topic) => <option key={topic}>{topic}</option>)}</select></label>
      <label className="block text-sm text-navy">1. What problem or opportunity are you addressing?<textarea name="problem" required minLength={20} maxLength={6000} rows={5} className="mt-2 w-full border border-line bg-white p-3 text-ink" placeholder="Describe the situation, who is affected, and why it matters."/></label>
      <label className="block text-sm text-navy">2. What approach are you proposing?<textarea name="approach" required minLength={20} maxLength={8000} rows={6} className="mt-2 w-full border border-line bg-white p-3 text-ink" placeholder="Explain the change you would like to explore and how it might work."/></label>
      <label className="block text-sm text-navy">3. Who may benefit?<textarea name="beneficiaries" maxLength={4000} rows={3} className="mt-2 w-full border border-line bg-white p-3 text-ink" placeholder="People, communities, or groups who may be affected."/></label>
      <label className="block text-sm text-navy">4. What trade-offs, risks, or unanswered questions should be considered?<textarea name="tradeoffs" maxLength={5000} rows={4} className="mt-2 w-full border border-line bg-white p-3 text-ink"/></label>
      <label className="block text-sm text-navy">5. Evidence or references (optional)<textarea name="evidence" maxLength={4000} rows={3} className="mt-2 w-full border border-line bg-white p-3 text-ink" placeholder="Add source names, publication details, or plain-text links. Check that you have the right to share them."/></label>
      <label className="block text-sm text-navy">6. What feedback would be most useful?<textarea name="feedback" maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3 text-ink" placeholder="What would you like people to examine or challenge?"/></label>
      <label className="block text-sm text-navy">Public display name<input name="displayName" maxLength={120} className={field} placeholder="A name or pseudonym"/></label>
      <fieldset className="border border-line p-4">
        <legend className="px-2 text-sm font-medium text-navy">Visibility</legend>
        <label className="flex gap-3 py-2 text-sm"><input type="radio" name="visibility" value="private" defaultChecked/><span><strong>Only me</strong><span className="block text-slate">Save as a private proposal draft.</span></span></label>
        <label className="flex gap-3 py-2 text-sm"><input type="radio" name="visibility" value="public"/><span><strong>Submit for public review</strong><span className="block text-slate">A person must approve it before it appears publicly.</span></span></label>
      </fieldset>
      <label className="flex items-start gap-3 text-sm leading-relaxed"><input type="checkbox" name="confirmPublic" value="yes" className="mt-1"/><span>I understand that a public proposal may be viewed and discussed by others after approval. Publication does not grant research permission, model-training permission, or institutional endorsement.</span></label>
      <button type="submit" disabled={pending} className="min-h-12 bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Saving proposal…" : "Save proposal"}</button>
      {message ? <p role="status" className="border border-line p-4 text-sm text-navy">{message}</p> : null}
    </form>
  );
}
