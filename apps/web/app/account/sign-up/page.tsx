import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { signUp } from "@/lib/auth/actions";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human Archive</p>
      <h1 className="mt-3 text-4xl text-navy">Create an account</h1>
      <p className="mt-4 max-w-xl leading-relaxed">An account lets you keep one provisional, self-reported record. It does not verify your identity, and it does not permit photographs, health information, or another person&apos;s history.</p>
      <AuthForm action={signUp} submitLabel="Create account" includeConfirm />
      <p className="mt-6 text-sm"><Link href="/account/sign-in" className="text-navy underline decoration-gold underline-offset-4">Already have an account</Link></p>
    </main>
  );
}
