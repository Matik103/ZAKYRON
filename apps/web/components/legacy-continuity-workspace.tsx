"use client";

import { useActionState } from "react";
import {
  addLegacyRecipient,
  createLegacyReleaseRule,
  revokeLegacyRecipient,
  updateLegacyReleaseRule,
} from "@/lib/archive/legacy-continuity-actions";
import { saveLegacyConsent } from "@/lib/archive/actions";

type Recipient = { id: string; fullName: string; email: string; relationship: string | null; status: string };
type ReleaseRule = {
  id: string; title: string; triggerType: string; releaseAt: string | null; status: string;
  recipientName: string; recipientEmail: string; deliveryStatus: string | null; itemCount: number;
};
type SelectableItem = { id: string; value: string; title: string; detail: string; kind: "archive_media" | "life_event" };

function Status({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex rounded-full border border-line px-2.5 py-1 text-xs text-slate">{children}</span>;
}

export function LegacyContinuityWorkspace({
  hasRecord, current, recipients, rules, items, minReleaseDate,
}: {
  hasRecord: boolean; current: Record<string, string>; recipients: Recipient[];
  rules: ReleaseRule[]; items: SelectableItem[]; minReleaseDate: string;
}) {
  const [consentMessage, saveConsent, consentPending] = useActionState(saveLegacyConsent, "");
  const [recipientMessage, saveRecipient, recipientPending] = useActionState(addLegacyRecipient, "");
  const [ruleMessage, saveRule, rulePending] = useActionState(createLegacyReleaseRule, "");

  if (!hasRecord) {
    return (
      <aside className="mt-8 max-w-4xl border border-line bg-white px-5 py-5 text-sm leading-relaxed">
        <p className="font-medium text-navy">Create your Human Record first</p>
        <p className="mt-2">Legacy & Continuity instructions belong to your own record. They cannot be created for another person.</p>
        <a href="/archive/record" className="mt-4 inline-flex min-h-11 items-center bg-navy px-4 text-ivory">Create your record</a>
      </aside>
    );
  }

  const remembranceGranted = current.legacy_remember === "granted";
  return (
    <div className="mt-9 space-y-8">
      <section className="grid gap-4 md:grid-cols-3">
        <div className="border border-line bg-white p-5"><p className="text-xs uppercase tracking-[0.12em] text-gold-deep">01 · Decide</p><h2 className="mt-2 text-xl text-navy">Your wishes come first</h2><p className="mt-2 text-sm leading-relaxed text-slate">Choose whether selected original records may be preserved and later opened by people you designate.</p></div>
        <div className="border border-line bg-white p-5"><p className="text-xs uppercase tracking-[0.12em] text-gold-deep">02 · Designate</p><h2 className="mt-2 text-xl text-navy">Name trusted people</h2><p className="mt-2 text-sm leading-relaxed text-slate">Provide their name and email. Being named does not grant immediate access or legal ownership.</p></div>
        <div className="border border-line bg-white p-5"><p className="text-xs uppercase tracking-[0.12em] text-gold-deep">03 · Continue</p><h2 className="mt-2 text-xl text-navy">Set release conditions</h2><p className="mt-2 text-sm leading-relaxed text-slate">Choose the exact items and whether release follows a date you set or independently verified death.</p></div>
      </section>

      <section className="border border-line bg-white p-5 md:p-7">
        <div className="max-w-3xl"><p className="text-xs uppercase tracking-[0.12em] text-gold-deep">Your permissions</p><h2 className="mt-2 text-2xl text-navy">Preservation and remembrance</h2><p className="mt-2 text-sm leading-relaxed text-slate">These are separate choices. Legacy remembrance is required before any release instruction can be created. You can withdraw it at any time; future releases then stop.</p></div>
        <form action={saveConsent} className="mt-6 space-y-5">
          <label className="flex items-start gap-3 text-sm leading-relaxed"><input type="checkbox" name="legacy_preserve" value="on" defaultChecked={current.legacy_preserve === "granted"} className="mt-1 size-4 accent-[#b58a3a]" /><span><strong className="text-navy">Legacy preservation</strong><span className="block text-slate">Allow selected original material to remain preserved under your instructions after death. This is not a promise of perpetual storage.</span></span></label>
          <label className="flex items-start gap-3 text-sm leading-relaxed"><input type="checkbox" name="legacy_remember" value="on" defaultChecked={remembranceGranted} className="mt-1 size-4 accent-[#b58a3a]" /><span><strong className="text-navy">Legacy remembrance</strong><span className="block text-slate">Allow the trusted recipients and release conditions you configure below to open only the items you select.</span></span></label>
          <p className="text-sm leading-relaxed text-slate">Generated likenesses and AI avatars are not offered. These permissions never authorize an imitation of your identity, voice, or beliefs.</p>
          <button disabled={consentPending} className="min-h-11 bg-navy px-5 text-sm text-ivory disabled:opacity-60">{consentPending ? "Saving…" : "Save my permissions"}</button>
          {consentMessage ? <p role="status" className="text-sm text-slate">{consentMessage}</p> : null}
        </form>
      </section>

      <section className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="border border-line bg-white p-5 md:p-7">
          <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">Trusted recipients</p><h2 className="mt-2 text-2xl text-navy">Who may receive access?</h2><p className="mt-2 text-sm leading-relaxed text-slate">Add people you trust. Their email is used only for a future release notice and secure access process. No invitation is sent now.</p>
          <form action={saveRecipient} className="mt-5 space-y-3">
            <label className="block text-sm text-navy">Full name<input name="fullName" required maxLength={120} autoComplete="name" className="mt-1 min-h-11 w-full border border-line bg-ivory px-3" /></label>
            <label className="block text-sm text-navy">Email address<input name="email" type="email" required maxLength={254} autoComplete="email" className="mt-1 min-h-11 w-full border border-line bg-ivory px-3" /></label>
            <label className="block text-sm text-navy">Relationship (optional)<input name="relationship" maxLength={80} className="mt-1 min-h-11 w-full border border-line bg-ivory px-3" placeholder="e.g. daughter, friend, mentor" /></label>
            <button disabled={recipientPending} className="min-h-11 border border-navy px-5 text-sm text-navy disabled:opacity-60">{recipientPending ? "Adding…" : "Add trusted recipient"}</button>
            {recipientMessage ? <p role="status" className="text-sm text-slate">{recipientMessage}</p> : null}
          </form>
          <div className="mt-7 space-y-3">
            {recipients.length ? recipients.map((person) => <div key={person.id} className="flex items-start justify-between gap-3 border-t border-line pt-3"><div className="min-w-0"><p className="font-medium text-navy">{person.fullName}</p><p className="break-all text-sm text-slate">{person.email}</p>{person.relationship ? <p className="text-xs text-slate">{person.relationship}</p> : null}<div className="mt-2"><Status>{person.status === "active" ? "Active designation" : "Revoked"}</Status></div></div>{person.status === "active" ? <form action={revokeLegacyRecipient}><input type="hidden" name="recipientId" value={person.id}/><button className="text-sm text-red-800 underline underline-offset-4">Revoke</button></form> : null}</div>) : <p className="border-t border-line pt-3 text-sm text-slate">No trusted recipients have been designated.</p>}
          </div>
        </div>

        <div className="border border-line bg-white p-5 md:p-7">
          <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">Release instructions</p><h2 className="mt-2 text-2xl text-navy">What should happen, and when?</h2><p className="mt-2 text-sm leading-relaxed text-slate">Each instruction applies to one recipient and a specific allow-list of original records. No recipient receives your whole archive by default. Death-based release requires both preservation and remembrance consent.</p>
          {!remembranceGranted ? <p className="mt-5 border-l-2 border-gold bg-[#f5f0e6] px-4 py-3 text-sm text-navy">Enable Legacy remembrance above before creating a release instruction.</p> : null}
          {recipients.filter((p) => p.status === "active").length === 0 ? <p className="mt-5 text-sm text-slate">Add an active trusted recipient before creating an instruction.</p> : null}
          <form action={saveRule} className="mt-5 space-y-4">
            <label className="block text-sm text-navy">Instruction name<input name="title" required maxLength={120} className="mt-1 min-h-11 w-full border border-line bg-ivory px-3" placeholder="e.g. Letters for my family" /></label>
            <label className="block text-sm text-navy">Recipient<select name="recipientId" required className="mt-1 min-h-11 w-full border border-line bg-ivory px-3">{recipients.filter((p) => p.status === "active").map((p) => <option key={p.id} value={p.id}>{p.fullName} · {p.email}</option>)}</select></label>
            <label className="block text-sm text-navy">Release condition<select name="triggerType" className="mt-1 min-h-11 w-full border border-line bg-ivory px-3"><option value="verified_death">After ZAKYRON independently verifies my death</option><option value="death_after_date">After verified death, but not before a date I choose</option><option value="scheduled_date">On a date I choose, while I am living or after</option></select></label>
            <label className="block text-sm text-navy">Release date (UTC; used only for date-based release)<input name="releaseDate" type="date" min={minReleaseDate} className="mt-1 min-h-11 w-full border border-line bg-ivory px-3" /></label>
            <fieldset className="space-y-2"><legend className="text-sm font-medium text-navy">Choose the original items to release</legend>
              {items.length ? items.map((item) => <label key={item.value} className="flex items-start gap-3 border-t border-line py-2 text-sm"><input type="checkbox" name="itemIds" value={item.value} className="mt-1 size-4 accent-[#b58a3a]" /><span><span className="block font-medium text-navy">{item.title}</span><span className="block text-slate">{item.detail}</span></span></label>) : <p className="text-sm text-slate">No eligible private archive items are available yet. Add original material in Personal archive or Life timeline first.</p>}
            </fieldset>
            <button disabled={!remembranceGranted || recipients.every((p) => p.status !== "active") || items.length === 0 || rulePending} className="min-h-12 bg-navy px-5 text-sm text-ivory disabled:opacity-50">{rulePending ? "Saving instruction…" : "Save release instruction"}</button>
            {ruleMessage ? <p role="status" className="text-sm text-slate">{ruleMessage}</p> : null}
          </form>
        </div>
      </section>

      <section className="border border-line bg-white p-5 md:p-7">
        <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">Your continuity plan</p><h2 className="mt-2 text-2xl text-navy">Saved instructions and release history</h2>
        <div className="mt-5 divide-y divide-line">
          {rules.length ? rules.map((rule) => <article key={rule.id} className="py-4 first:pt-0"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-medium text-navy">{rule.title}</h3><p className="mt-1 text-sm text-slate">For {rule.recipientName} · {rule.recipientEmail}</p><p className="mt-1 text-sm text-slate">{rule.triggerType === "verified_death" ? "After independently verified death" : (rule.triggerType === "death_after_date" ? "After verified death and not before " : "Scheduled for ") + (rule.releaseAt ? new Date(rule.releaseAt).toLocaleDateString("en-CA", { timeZone: "UTC" }) : "date not set") + " (UTC)"} · {rule.itemCount} selected item(s)</p><div className="mt-2 flex flex-wrap gap-2"><Status>{rule.status}</Status>{rule.deliveryStatus ? <Status>Delivery: {rule.deliveryStatus}</Status> : <Status>Not yet triggered</Status>}</div></div>{rule.status !== "revoked" ? <div className="flex gap-3"><form action={updateLegacyReleaseRule}><input type="hidden" name="ruleId" value={rule.id}/><input type="hidden" name="status" value={rule.status === "paused" ? "active" : "paused"}/><button className="text-sm text-navy underline underline-offset-4">{rule.status === "paused" ? "Resume" : "Pause"}</button></form><form action={updateLegacyReleaseRule}><input type="hidden" name="ruleId" value={rule.id}/><input type="hidden" name="status" value="revoked"/><button className="text-sm text-red-800 underline underline-offset-4">Revoke</button></form></div> : null}</div></article>) : <p className="text-sm text-slate">No release instructions have been created.</p>}
        </div>
      </section>

      <section className="max-w-4xl border-l-2 border-gold bg-[#eee8dc] px-5 py-4">
        <h2 className="font-medium text-navy">Important safeguards</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate">
          <li>A family relationship or trusted-recipient designation does not itself grant access or transfer ownership.</li>
          <li>Death-based release waits for ZAKYRON&apos;s independent verification process. A submitted report, inactivity, or an email from a relative is not proof of death.</li>
          <li>Scheduled releases follow the date you select and remain subject to your latest consent, recipient status, and the continued eligibility of the selected records.</li>
          <li>Incapacity or emergency access is not automatically inferred. It requires a separate, independently authorized process and is not enabled by this release scheduler.</li>
          <li>Private correspondence may contain information about other living people. Only select material you have the right to share, and do not treat this as a will or replacement for estate law.</li>
          <li>Every access attempt should be time-limited, single-use, recorded, and revocable before it is redeemed.</li>
        </ul>
      </section>
    </div>
  );
}
