"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CHECK_EMAIL } from "@/lib/auth/registration";
import { resendVerification } from "@/lib/auth/actions";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2";

export function AuthForm({
  action,
  submitLabel,
  mode,
  nextPath,
  notice,
}: {
  action: (state: string, formData: FormData) => Promise<string>;
  submitLabel: string;
  mode: "sign-in" | "sign-up" | "recover" | "password";
  nextPath?: string;
  notice?: string;
}) {
  const [message, formAction, pending] = useActionState(action, "");
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  if (mode === "sign-up" && message === CHECK_EMAIL) {
    return <VerificationSent email={email} />;
  }
  const passwordType = showPassword ? "text" : "password";
  return (
    <form action={formAction} className="mt-8 max-w-md space-y-5">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      {mode !== "password" ? (
        <label className="block text-sm text-navy">
          Email address
          <input name="email" type="email" required autoComplete="email" maxLength={254} value={mode === "sign-up" ? email : undefined} onChange={mode === "sign-up" ? (event) => setEmail(event.target.value) : undefined} className={field} />
        </label>
      ) : null}
      {mode === "sign-up" ? (
        <label className="block text-sm text-navy">
          Display name <span className="text-slate">(optional)</span>
          <input name="displayName" maxLength={80} autoComplete="nickname" className={field} />
        </label>
      ) : null}
      {mode !== "recover" ? (
        <label className="block text-sm text-navy">
          Password
          <span className="mt-2 flex gap-2">
            <input name="password" type={passwordType} required minLength={mode === "sign-in" ? 8 : 10} autoComplete={mode === "sign-in" ? "current-password" : "new-password"} className="min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2" />
            <button type="button" className="min-h-12 shrink-0 border border-navy px-3 text-sm text-navy" aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
        </label>
      ) : null}
      {mode === "sign-up" || mode === "password" ? (
        <>
          <label className="block text-sm text-navy">
            Confirm password
            <input name="confirm" type={passwordType} required minLength={10} autoComplete="new-password" className={field} />
          </label>
          <p className="text-sm leading-relaxed text-slate">Use 10 to 72 characters, with an uppercase letter, a lowercase letter, and a number. The password is kept by the sign-in service. It is not stored in an archive record.</p>
        </>
      ) : null}
      {mode === "sign-up" ? (
        <>
          <label className="flex items-start gap-3 text-sm leading-relaxed">
            <input type="checkbox" name="terms" value="yes" className="mt-1" />
            <span>I accept the <Link href="/terms" className="text-navy underline decoration-gold underline-offset-4">Terms of Use</Link> and <Link href="/privacy" className="text-navy underline decoration-gold underline-offset-4">Privacy Policy</Link>. This does not publish a record, share anything with family, or join research.</span>
          </label>
          <div className="hidden" aria-hidden="true">
            <label>Leave this field empty<input name="company_website" tabIndex={-1} autoComplete="off" /></label>
          </div>
        </>
      ) : null}
      <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">
        {pending ? "Please wait…" : submitLabel}
      </button>
      {notice ? <p className="text-sm leading-relaxed text-teal">{notice}</p> : null}
      {message ? <p role="alert" className="text-sm leading-relaxed text-ink">{message}</p> : null}
    </form>
  );
}

function VerificationSent({ email }: { email: string }) {
  const [message, formAction, pending] = useActionState(resendVerification, "");
  return (
    <div className="mt-8 max-w-md space-y-4">
      <p role="status" className="text-sm leading-relaxed text-teal">If this address can be used, a verification message will be sent. Open it before signing in. Creating an account does not publish a human record.</p>
      <form action={formAction} className="space-y-3">
        <input type="hidden" name="email" value={email} />
        <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center border border-navy px-6 text-sm text-navy disabled:opacity-60">
          {pending ? "Please wait…" : "Resend verification email"}
        </button>
      </form>
      {message ? <p role="status" className="text-sm leading-relaxed">{message}</p> : null}
    </div>
  );
}
