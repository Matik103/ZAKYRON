import type { Metadata } from "next";
import { LocalNoticeForm } from "@/components/local-notice-form";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <main className="mx-auto grid max-w-6xl gap-12 px-6 py-16 lg:grid-cols-[1fr_1fr]">
      <div>
        <p className="text-sm tracking-[0.14em] text-gold-deep">Contact</p>
        <h1 className="mt-3 text-4xl text-navy">Institutional inquiries.</h1>
        <p className="mt-4 text-lg leading-relaxed">
          Use this form to see the inquiry layout. It does not send email, open a ticket, or store what you type after you leave the page.
        </p>
      </div>
      <LocalNoticeForm
        submitLabel="Send inquiry"
        heldMessage="Nothing was sent. There is no inbox connected to this preview."
        fields={[
          { name: "name", label: "Your name" },
          { name: "email", label: "Email", type: "email" },
          { name: "message", label: "Message", multiline: true },
        ]}
      />
    </main>
  );
}
