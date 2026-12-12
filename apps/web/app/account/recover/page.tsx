import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { recoverPassword } from "@/lib/auth/actions";

export const metadata: Metadata = { title: "Reset password" };

export default function RecoverPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human Archive</p>
      <h1 className="mt-3 text-4xl text-navy">Reset your password</h1>
      <p className="mt-4 max-w-xl leading-relaxed">Enter the email address for your account. The response is the same whether or not an account exists.</p>
      <AuthForm action={recoverPassword} submitLabel="Send recovery message" includePassword={false} />
      <p className="mt-6 text-sm"><Link href="/account/sign-in" className="text-navy underline decoration-gold underline-offset-4">Return to sign in</Link></p>
    </main>
  );
}
