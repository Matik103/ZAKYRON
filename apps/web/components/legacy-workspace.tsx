"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveLegacyConsent } from "@/lib/archive/actions";

export function LegacyWorkspace({
  hasRecord,
  current,
}: {
  hasRecord: boolean;
  current: Record<string, string>;
}) {
  const [message, save, pending] = useActionState(saveLegacyConsent, "");

  if (!hasRecord) {
    return (
      <aside className="mt-8 max-w-2xl border border-line bg-white px-5 py-4 text-sm leading-relaxed">
        <p className="font-medium text-navy">Create your record first</p>
        <p className="mt-2">Legacy choices belong to the one provisional record this account can hold.</p>
        <p className="mt-4"><Link href="/archive/record" className="inline-flex min-h-11 items-center bg-navy px-4 text-ivory">Create your record</Link></p>
      </aside>
    );
  }

  return (
    <section className="mt-8 max-w-2xl border border-line bg-white px-5 py-4">
      <h2 className="text-2xl text-navy">Your legacy choices</h2>
      <p className="mt-2 text-sm leading-relaxed">Each choice starts as no. Saving writes a new decision and keeps the earlier one. These choices do not name heirs, schedule access, or create a generated likeness.</p>
      <form action={save} className="mt-6 space-y-5">
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input type="checkbox" name="legacy_preserve" value="on" defaultChecked={current.legacy_preserve === "granted"} className="mt-1" />
          <span>
            <span className="font-medium text-navy">Legacy preservation</span>
            {current.legacy_preserve === "granted" ? " — currently granted" : " — currently off"}
            <span className="mt-1 block text-slate">Record that selected original material may be kept after death. This does not schedule heir access.</span>
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input type="checkbox" name="legacy_remember" value="on" defaultChecked={current.legacy_remember === "granted"} className="mt-1" />
          <span>
            <span className="font-medium text-navy">Legacy remembrance</span>
            {current.legacy_remember === "granted" ? " — currently granted" : " — currently off"}
            <span className="mt-1 block text-slate">Record that designated people may later open selected original memories. This does not open access today.</span>
          </span>
        </label>
        <p className="text-sm leading-relaxed text-slate">Generated likeness — unavailable. A generated representation is not offered and cannot be consented to here.</p>
        <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Saving…" : "Record these legacy choices"}</button>
        {message ? <p role="status" className="text-sm leading-relaxed">{message}</p> : null}
      </form>
    </section>
  );
}
