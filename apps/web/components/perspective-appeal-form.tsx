"use client";

import { useActionState } from "react";
import { submitPerspectiveAppeal } from "@/lib/perspectives/actions";

export function AppealForm({ contributionId }: { contributionId: string }) {
  const [message, action, pending] = useActionState(submitPerspectiveAppeal, "");
  return (
    <form action={action} className="mt-8 space-y-3 border border-line p-4">
      <input type="hidden" name="id" value={contributionId} />
      <h2 className="text-xl text-navy">Appeal this decision</h2>
      <p className="text-sm text-slate">A second reviewer will consider the earlier decision. An appeal does not publish the contribution by itself.</p>
      <label className="block text-sm text-navy">
        Why should this decision be reviewed again?
        <textarea name="reason" required minLength={12} maxLength={2000} rows={4} className="mt-2 w-full border border-line bg-white p-3" />
      </label>
      <button disabled={pending} className="min-h-11 bg-navy px-4 text-sm text-ivory disabled:opacity-60">
        {pending ? "Sending…" : "Submit appeal"}
      </button>
      {message ? (
        <p role="status" className="text-sm">
          {message}
        </p>
      ) : null}
    </form>
  );
}
