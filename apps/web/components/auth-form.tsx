"use client";

import { useActionState } from "react";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2";

export function AuthForm({
  action,
  submitLabel,
  includePassword = true,
  includeConfirm = false,
  nextPath,
  notice,
}: {
  action: (state: string, formData: FormData) => Promise<string>;
  submitLabel: string;
  includePassword?: boolean;
  includeConfirm?: boolean;
  nextPath?: string;
  notice?: string;
}) {
  const [message, formAction, pending] = useActionState(action, "");
  return (
    <form action={formAction} className="mt-8 max-w-md space-y-5">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      <label className="block text-sm text-navy">
        Email address
        <input name="email" type="email" required autoComplete="email" maxLength={254} className={field} />
      </label>
      {includePassword ? (
        <label className="block text-sm text-navy">
          Password
          <input name="password" type="password" required minLength={8} autoComplete={includeConfirm ? "new-password" : "current-password"} className={field} />
        </label>
      ) : null}
      {includeConfirm ? (
        <label className="block text-sm text-navy">
          Confirm password
          <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={field} />
        </label>
      ) : null}
      <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">
        {pending ? "Please wait…" : submitLabel}
      </button>
      {notice ? <p className="text-sm leading-relaxed text-teal">{notice}</p> : null}
      {message ? <p role="alert" className="text-sm leading-relaxed text-ink">{message}</p> : null}
    </form>
  );
}
