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
      <div className="mt-4 max-w-xl space-y-4 leading-relaxed">
        <p>An account is how you sign in to keep a private, self-reported record later. Registration does not verify your identity, and it does not publish personal information.</p>
        <p>Accepting the terms is not permission to create a public human record, upload documents, share information with family, or take part in research. Those choices stay off until you make each one separately.</p>
      </div>
      <AuthForm action={signUp} submitLabel="Create account" mode="sign-up" />
      <p className="mt-6 text-sm"><Link href="/account/sign-in" className="text-navy underline decoration-gold underline-offset-4">Already have an account</Link></p>
      <p className="mt-2 text-sm"><Link href="/account/recover" className="text-navy underline decoration-gold underline-offset-4">Forgot your password</Link></p>
    </main>
  );
}
