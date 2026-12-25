import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { adminRecoverPassword } from "@/lib/admin/actions";

export const metadata: Metadata = { title: "Staff password recovery" };

export default function AdminRecoverPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">ZAKYRON staff</p>
      <h1 className="mt-3 text-4xl text-navy">Reset a staff password</h1>
      <p className="mt-4 max-w-xl leading-relaxed">Enter the staff email address. The response is the same whether or not a staff account exists.</p>
      <AuthForm action={adminRecoverPassword} submitLabel="Send recovery message" mode="recover" />
      <p className="mt-6 text-sm"><Link href="/admin/sign-in" className="text-navy underline decoration-gold underline-offset-4">Return to staff sign in</Link></p>
    </main>
  );
}
