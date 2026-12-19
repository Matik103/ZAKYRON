"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveAccountConsent } from "@/lib/auth/account-consent";

const OPTIONAL = [
  ["human_record", "Human record", "Record that you intend to keep a private provisional record. Creating the record is a separate step on the Human record page."],
  ["public_publication", "Public publication", "A separate permission to publish. Nothing becomes public by turning this on today."],
  ["research_participation", "Research participation", "A separate permission. Registration and sign-in do not enroll you in research."],
  ["family_sharing", "Family sharing", "A separate permission. Nothing is shared with relatives by turning this on today."],
  ["communications", "Optional messages", "Occasional institutional messages. This is not required for an account."],
] as const;

export function AccountConsent({ current }: { current: Record<string, string> }) {
  const [message, save, pending] = useActionState(saveAccountConsent, "");
  const legalGranted = current.terms_of_use === "granted" && current.privacy_policy === "granted";
  return (
    <section className="mt-10 max-w-2xl border-t border-line pt-8">
      <h2 className="text-2xl text-navy">Account choices</h2>
      <p className="mt-2 text-sm leading-relaxed">These choices belong to your account. They are separate from a human record. Optional choices start off. Saving adds a new decision and keeps the earlier one.</p>
      <form action={save} className="mt-6 space-y-5">
        {legalGranted ? <p className="text-sm">Terms of Use and Privacy Policy: accepted for this account.</p> : (
          <label className="flex items-start gap-3 text-sm leading-relaxed">
            <input type="checkbox" name="legal" value="yes" />
            <span>I accept the <Link href="/terms" className="text-navy underline decoration-gold underline-offset-4">Terms of Use</Link> and <Link href="/privacy" className="text-navy underline decoration-gold underline-offset-4">Privacy Policy</Link>.</span>
          </label>
        )}
        {OPTIONAL.map(([name, title, detail]) => (
          <label key={name} className="flex items-start gap-3 text-sm leading-relaxed">
            <input type="checkbox" name={name} value="on" defaultChecked={current[name] === "granted"} />
            <span>
              <span className="font-medium text-navy">{title}</span>
              {current[name] === "granted" ? " — currently granted" : " — currently off"}
              <span className="mt-1 block text-slate">{detail}</span>
            </span>
          </label>
        ))}
        <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Saving…" : "Record these choices"}</button>
        {message ? <p role="status" className="text-sm leading-relaxed">{message}</p> : null}
      </form>
    </section>
  );
}
