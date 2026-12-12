import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { updatePassword } from "@/lib/auth/actions";

export const metadata: Metadata = { title: "Choose a new password" };

export default function UpdatePasswordPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human Archive</p>
      <h1 className="mt-3 text-4xl text-navy">Choose a new password</h1>
      <p className="mt-4 max-w-xl leading-relaxed">Use this page only from a recovery link. If your session has ended, request another message.</p>
      <AuthForm action={updatePassword} submitLabel="Save password" mode="password" />
    </main>
  );
}
