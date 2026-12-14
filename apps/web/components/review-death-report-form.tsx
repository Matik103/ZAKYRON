"use client";

import { useActionState } from "react";
import { reviewDeathReport } from "@/lib/archive/actions";

export function ReviewDeathReportForm({ reportId }: { reportId: string }) {
  const [message, action, pending] = useActionState(reviewDeathReport, "");
  return (
    <form action={action} className="mt-4 space-y-3 border-t border-line pt-4">
      <input type="hidden" name="reportId" value={reportId} />
      <label className="block text-sm text-navy">Decision
        <select name="decision" className="mt-2 min-h-11 w-full border border-line bg-white px-3 text-ink">
          <option value="under_review">Keep under review</option>
          <option value="verified">Verify death report</option>
          <option value="rejected">Reject report</option>
        </select>
      </label>
      <label className="block text-sm text-navy">Review rationale <span className="text-slate">(minimum 20 characters)</span>
        <textarea name="reviewNote" required minLength={20} maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
      </label>
      <button type="submit" disabled={pending} className="min-h-11 bg-navy px-4 text-sm text-ivory disabled:opacity-60">{pending ? "Recording…" : "Record death-report decision"}</button>
      {message ? <p role="status" className="text-sm text-slate">{message}</p> : null}
    </form>
  );
}
