import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { adminSignIn } from "@/lib/admin/actions";
import { safeAdminNextPath } from "@/lib/admin/host";

export const metadata: Metadata = { title: "Staff sign in" };

export default function AdminSignInPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-6 py-16"><p className="text-sm">Loading staff sign in…</p></main>}>
      <AdminSignInSession searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminSignInSession({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  const nextPath = safeAdminNextPath(params.next);
  const error = params.error === "staff"
    ? "Those details could not be used. Check them and try again."
    : params.error === "expired"
      ? "That link has expired or was already used. Request a new one."
      : params.error === "unavailable"
        ? "The staff sign-in service is unavailable right now."
        : undefined;
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">ZAKYRON staff</p>
      <h1 className="mt-3 text-4xl text-navy">Staff sign in</h1>
      <p className="mt-4 max-w-xl leading-relaxed">Staff accounts are created by an administrator. There is no staff sign-up. Use the invitation message to set your password, then sign in here to review submitted work.</p>
      {error ? <p role="alert" className="mt-6 max-w-xl text-sm text-ink">{error}</p> : null}
      <AuthForm action={adminSignIn} submitLabel="Sign in" mode="sign-in" nextPath={nextPath} />
      <p className="mt-6 text-sm"><Link href="/admin/recover" className="text-navy underline decoration-gold underline-offset-4">Forgot your password</Link></p>
    </main>
  );
}
