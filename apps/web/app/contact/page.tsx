import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to understand ZAKYRON's correspondence while the institution is still being formed.",
};

export default function ContactPage() {
  return (
    <main>
      <article className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-sm tracking-[0.14em] text-gold-deep">Contact</p>
        <h1 className="mt-3 text-4xl text-navy md:text-5xl">Correspondence will open when it can be answered properly.</h1>
        <p className="mt-5 text-lg leading-relaxed">ZAKYRON does not yet have a public inbox. A message typed into this website would not reach a person, and this page will not pretend that it does. When the institution can receive research, archival, and governance correspondence with care, a real route will be published here.</p>

        <h2 className="pt-10 text-2xl text-navy">The conversations that matter</h2>
        <p>The work will eventually need people who know civil registration and mortality statistics, people who have kept community memory, people who can design oversight that outlasts a founder, and people who can build storage that still opens in fifty years. Those are the conversations worth having. They are not served by a form that stores nothing and replies to no one.</p>

        <h2 className="pt-8 text-2xl text-navy">Until then</h2>
        <p>The public argument of the institution is on this site. The <Link href="/mission" className="text-navy underline decoration-gold underline-offset-4">mission</Link>, the <Link href="/methodology" className="text-navy underline decoration-gold underline-offset-4">standard of evidence</Link>, and the <Link href="/governance" className="text-navy underline decoration-gold underline-offset-4">approach to stewardship</Link> are the right places to understand what ZAKYRON intends to become.</p>
        <p>Please do not send identity documents, health information, or family histories to an address that does not exist. There is nothing here that can hold them safely.</p>
      </article>
    </main>
  );
}
