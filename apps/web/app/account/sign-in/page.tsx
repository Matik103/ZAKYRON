import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { safeNextPath } from "@/lib/archive/input";
import { signIn } from "@/lib/auth/actions";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; notice?: string }> }) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human Archive</p>
      <h1 className="mt-3 text-4xl text-navy">Sign in</h1>
      <p className="mt-4 max-w-xl leading-relaxed">A private record belongs to the person who creates it. Signing in opens only your own provisional record, timeline, and consent history.</p>
      <Suspense fallback={<p className="mt-8 text-sm">Loading sign in…</p>}>
        <SignInSession searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-sm"><Link href="/account/recover" className="text-navy underline decoration-gold underline-offset-4">Forgot your password</Link></p>
      <p className="mt-2 text-sm"><Link href="/account/sign-up" className="text-navy underline decoration-gold underline-offset-4">Create an account</Link></p>
    </main>
  );
}

async function SignInSession({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; notice?: string }> }) {
  const params = await searchParams;
  const nextPath = safeNextPath(params.next);
  const notice = params.notice === "check-email"
    ? "If this address can be used, a confirmation message will be sent. Open it before signing in."
    : undefined;
  const error = params.error === "expired"
    ? "That link has expired or was already used. Request a new one."
    : params.error === "unavailable"
      ? "The archive sign-in service is unavailable right now."
      : undefined;
  return (
    <>
      {error ? <p role="alert" className="mt-6 max-w-xl text-sm text-ink">{error}</p> : null}
      <AuthForm action={signIn} submitLabel="Sign in" mode="sign-in" nextPath={nextPath} notice={notice} />
      <p className="mt-4 max-w-md text-sm leading-relaxed text-slate">If you have not verified your email, open the verification message or request another one from the registration page.</p>
    </>
  );
}
