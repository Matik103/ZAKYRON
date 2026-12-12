import type { Metadata } from "next";
import { LocalNoticeForm } from "@/components/local-notice-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "A local demonstration of the proposed ZAKYRON institutional inquiry form.",
};

export default function ContactPage() {
  return (
    <main className="mx-auto grid max-w-6xl gap-12 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <p className="text-sm tracking-[0.14em] text-gold-deep">Contact and inquiries</p>
        <h1 className="mt-3 text-4xl text-navy md:text-5xl">Start a thoughtful conversation.</h1>
        <p className="mt-4 text-lg leading-relaxed">ZAKYRON is being developed as a long-term human archive and research initiative. The areas below describe the kinds of conversations that may become relevant as the project develops.</p>
        <div className="mt-8 space-y-5">
          <section><h2 className="text-lg text-navy">Research and data methodology</h2><p className="mt-1 text-sm leading-relaxed">Ideas about responsible population statistics, mortality research, data quality, and scientific collaboration.</p></section>
          <section><h2 className="text-lg text-navy">Archives and preservation</h2><p className="mt-1 text-sm leading-relaxed">Experience in oral history, public archives, digital preservation, and community-led memory work.</p></section>
          <section><h2 className="text-lg text-navy">Governance and rights</h2><p className="mt-1 text-sm leading-relaxed">Privacy, ethics, legal structure, child protection, accessibility, and long-term institutional stewardship.</p></section>
          <section><h2 className="text-lg text-navy">Technical infrastructure</h2><p className="mt-1 text-sm leading-relaxed">Security, resilient storage, open standards, interoperability, and responsible data systems.</p></section>
        </div>
      </div>
      <section className="border border-line bg-white/50 p-6">
        <h2 className="text-2xl text-navy">Inquiry form preview</h2>
        <p className="mt-2 text-sm leading-relaxed">This form is local to your browser session. It does not send email, create a ticket, or store a message on a server. Do not enter confidential or sensitive personal information.</p>
        <div className="mt-6">
          <LocalNoticeForm
            submitLabel="Preview inquiry"
            heldMessage="Nothing was sent or stored. The ZAKYRON contact workflow is not connected yet."
            fields={[
              { name: "name", label: "Display name (optional; use an example only)" },
              { name: "email", label: "Contact email (example only; no message will be sent)", type: "email" },
              { name: "message", label: "General area of interest (do not include confidential details)", multiline: true },
            ]}
          />
        </div>
      </section>
    </main>
  );
}
