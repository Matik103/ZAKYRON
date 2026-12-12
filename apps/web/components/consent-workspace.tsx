"use client";

import { useActionState } from "react";
import { CONSENT_PURPOSES } from "@/lib/archive/input";
import { saveConsent } from "@/lib/archive/actions";

export function ConsentWorkspace({ current }: { current: Record<string, string> }) {
  const [message, save, pending] = useActionState(saveConsent, "");
  return (
    <section className="mt-10 max-w-2xl border-t border-line pt-8">
      <h2 className="text-2xl text-navy">Your choices</h2>
      <p className="mt-2 text-sm leading-relaxed">Each choice is off until you turn it on. Saving writes a new decision. It does not erase the earlier one. Research is not included with your account.</p>
      <form action={save} className="mt-6 space-y-5">
        {CONSENT_PURPOSES.map((item) => (
          <label key={item.purpose} className="flex items-start gap-3 text-sm leading-relaxed">
            <input
              type="checkbox"
              name={item.purpose}
              value="on"
              defaultChecked={current[item.purpose] === "granted"}
              disabled={item.locked}
              className="mt-1"
            />
            <span>
              <span className="font-medium text-navy">{item.title}</span>
              {item.locked ? " — unavailable" : current[item.purpose] === "granted" ? " — currently granted" : " — currently off"}
              <span className="mt-1 block text-slate">{item.detail}</span>
            </span>
          </label>
        ))}
        <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Saving…" : "Record these choices"}</button>
        {message ? <p role="status" className="text-sm leading-relaxed">{message}</p> : null}
      </form>
    </section>
  );
}
