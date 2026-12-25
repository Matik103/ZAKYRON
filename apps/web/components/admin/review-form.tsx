"use client";

import { useActionState } from "react";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2";

export function AdminReviewForm({
  action,
  id,
  idName = "id",
  decisions,
  decisionName = "decision",
  noteLabel = "Review note",
  submitLabel = "Record decision",
  requireNote = true,
}: {
  action: (state: string, formData: FormData) => Promise<string>;
  id: string;
  idName?: string;
  decisions: { value: string; label: string }[];
  decisionName?: string;
  noteLabel?: string;
  submitLabel?: string;
  requireNote?: boolean;
}) {
  const [message, formAction, pending] = useActionState(action, "");
  return (
    <form action={formAction} className="mt-4 space-y-3 border-t border-line pt-4">
      <input type="hidden" name={idName} value={id} />
      <label className="block text-sm text-navy">
        Decision
        <select name={decisionName} className={field}>
          {decisions.map((decision) => (
            <option key={decision.value} value={decision.value}>{decision.label}</option>
          ))}
        </select>
      </label>
      {requireNote ? (
        <label className="block text-sm text-navy">
          {noteLabel}
          <textarea name="note" required minLength={10} maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
        </label>
      ) : null}
      <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center bg-navy px-4 text-sm text-ivory disabled:opacity-60">
        {pending ? "Recording…" : submitLabel}
      </button>
      {message ? <p role="status" className="text-sm text-slate">{message}</p> : null}
    </form>
  );
}

export function AdminInviteForm({
  action,
}: {
  action: (state: string, formData: FormData) => Promise<string>;
}) {
  const [message, formAction, pending] = useActionState(action, "");
  return (
    <form action={formAction} className="mt-6 max-w-xl space-y-4 border border-line bg-white p-5">
      <label className="block text-sm text-navy">
        Email address
        <input name="email" type="email" required maxLength={254} autoComplete="off" className={field} />
      </label>
      <label className="block text-sm text-navy">
        Display name <span className="text-slate">(optional)</span>
        <input name="displayName" maxLength={80} className={field} />
      </label>
      <label className="block text-sm text-navy">
        Role
        <select name="role" className={field} defaultValue="moderator">
          <option value="admin">Administrator</option>
          <option value="moderator">Perspectives moderator</option>
          <option value="atlas_reviewer">Atlas reviewer</option>
        </select>
      </label>
      <p className="text-sm leading-relaxed text-slate">Staff accounts are created here. There is no public staff sign-up. The invited person receives a message and sets their own password.</p>
      <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center bg-navy px-4 text-sm text-ivory disabled:opacity-60">
        {pending ? "Sending…" : "Create staff account and send invitation"}
      </button>
      {message ? <p role="status" className="text-sm text-slate">{message}</p> : null}
    </form>
  );
}

export function AdminDisableForm({
  action,
  userId,
}: {
  action: (state: string, formData: FormData) => Promise<string>;
  userId: string;
}) {
  const [message, formAction, pending] = useActionState(action, "");
  return (
    <form action={formAction} className="mt-3">
      <input type="hidden" name="userId" value={userId} />
      <button type="submit" disabled={pending} className="min-h-10 border border-navy px-3 text-xs text-navy disabled:opacity-60">
        {pending ? "Disabling…" : "Disable access"}
      </button>
      {message ? <p role="status" className="mt-2 text-sm text-slate">{message}</p> : null}
    </form>
  );
}
