import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { adminUpdatePassword } from "@/lib/admin/actions";

export const metadata: Metadata = { title: "Set staff password" };

export default function AdminSetPasswordPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">ZAKYRON staff</p>
      <h1 className="mt-3 text-4xl text-navy">Create your staff password</h1>
      <p className="mt-4 max-w-xl leading-relaxed">Open this page from the invitation or recovery message. After the password is saved, staff access becomes active.</p>
      <AuthForm action={adminUpdatePassword} submitLabel="Save password" mode="password" />
    </main>
  );
}
