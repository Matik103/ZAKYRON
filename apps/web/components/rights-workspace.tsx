"use client";

import { useActionState } from "react";
import { requestDeletion } from "@/lib/archive/rights";

export function RightsWorkspace({
  requests,
}: {
  requests: Array<{ id: string; status: string; createdAt: string; note: string }>;
}) {
  const [message, submit, pending] = useActionState(requestDeletion, "");
  return (
    <section className="mt-8 max-w-2xl space-y-8">
      <div className="border border-line bg-white px-5 py-5">
        <h2 className="text-2xl text-navy">Export your data</h2>
        <p className="mt-2 text-sm leading-relaxed">Download the private archive data this account can read: the provisional record, timeline events, evidence notes, consent history, correction requests, and contributions. The file stays on your device. It is not a public copy.</p>
        <a href="/api/archive/export" className="mt-4 inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory">Download my archive data</a>
      </div>
      <form action={submit} className="border border-line bg-white px-5 py-5">
        <h2 className="text-2xl text-navy">Request deletion</h2>
        <p className="mt-2 text-sm leading-relaxed">A deletion request is recorded for review. This form does not erase the account, the record, backups, or audit history. Some facts may need to remain where the law or another person&apos;s rights require it. The review will say what can be removed and what must stay.</p>
        <label className="mt-4 block text-sm text-navy">
          Note for the review <span className="text-slate">(optional)</span>
          <textarea name="note" maxLength={2000} rows={4} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
        </label>
        <label className="mt-4 flex items-start gap-3 text-sm leading-relaxed">
          <input type="checkbox" name="confirm" value="yes" className="mt-1" />
          <span>I understand this records a deletion request. It does not complete deletion.</span>
        </label>
        <button type="submit" disabled={pending} className="mt-4 inline-flex min-h-12 items-center border border-navy px-6 text-sm text-navy disabled:opacity-60">{pending ? "Recording…" : "Submit deletion request"}</button>
        {message ? <p role="status" className="mt-3 text-sm leading-relaxed">{message}</p> : null}
      </form>
      <div>
        <h2 className="text-2xl text-navy">Your rights requests</h2>
        {requests.length === 0 ? <p className="mt-3 text-sm text-slate">No deletion request has been recorded from this account.</p> : (
          <ul className="mt-4 space-y-3">
            {requests.map((request) => (
              <li key={request.id} className="border border-line bg-white px-4 py-3 text-sm">
                <p className="font-medium text-navy">Deletion · {request.status.replaceAll("_", " ")}</p>
                <p className="mt-1 text-slate">{request.createdAt.slice(0, 10)}</p>
                {request.note ? <p className="mt-2 leading-relaxed">{request.note}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
