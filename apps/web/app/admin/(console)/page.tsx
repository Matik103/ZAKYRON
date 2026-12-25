import type { Metadata } from "next";
import Link from "next/link";
import { AdminPage } from "@/components/admin/admin-page";
import { adminLinksFor } from "@/lib/admin/nav";
import { requireStaffSession } from "@/lib/admin/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Review overview" };

const labels: Record<string, { href: string; label: string; detail: string }> = {
  perspective_contributions: { href: "/admin/perspectives", label: "Perspective contributions", detail: "Public submissions waiting for a publication decision." },
  perspective_comments: { href: "/admin/perspectives", label: "Perspective comments", detail: "Comments and replies waiting for review." },
  perspective_reports: { href: "/admin/perspectives", label: "Perspective reports", detail: "Safety and rights reports on published material." },
  perspective_appeals: { href: "/admin/perspectives", label: "Perspective appeals", detail: "Second-review requests after a moderation decision." },
  atlas_events: { href: "/admin/atlas", label: "Atlas events", detail: "Birth and death events submitted with evidence." },
  death_reports: { href: "/admin/atlas", label: "Death reports", detail: "Authorised third-party death reports. Submission is not verification." },
  corrections: { href: "/admin/corrections", label: "Correction requests", detail: "Locked-record corrections submitted by account owners." },
  rights_requests: { href: "/admin/rights", label: "Rights requests", detail: "Deletion requests recorded for review. Completing a request does not erase backups." },
  contact_inquiries: { href: "/admin/inquiries", label: "Correspondence", detail: "Contact, research, institutional, archive, governance, and media inquiries." },
  research_requests: { href: "/admin/research", label: "Research access", detail: "Research access requests stored for review. Approval does not open identifiable records." },
};

export default function AdminOverviewPage() {
  return <AdminPage><AdminOverviewSession /></AdminPage>;
}

async function AdminOverviewSession() {
  const staff = await requireStaffSession("/admin");
  const supabase = await createSupabaseServerClient();
  const countsResult = supabase ? await supabase.rpc("admin_queue_counts") : { data: null, error: { message: "unavailable" } };
  const counts = countsResult.error || !countsResult.data || typeof countsResult.data !== "object"
    ? null
    : countsResult.data as Record<string, number>;
  const links = adminLinksFor(staff.role).filter((item) => item.href !== "/admin");

  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Staff review</p>
      <h1 className="mt-3 text-4xl text-navy">What people have submitted</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Ordinary accounts, researchers, and correspondents keep submitting through the public and archive workflows. This workspace shows those stored submissions for review. Private drafts and unrelated personal records stay closed.</p>
      {countsResult.error ? <p role="alert" className="mt-8 border border-line p-5 text-sm">Queue counts could not be loaded. No empty-queue state is shown because the review schema may be unavailable.</p> : null}
      <section className="mt-10 grid gap-4 md:grid-cols-2">
        {Object.entries(labels).filter(([key]) => counts && key in counts).map(([key, item]) => (
          <Link key={key} href={item.href} className="border border-line bg-white p-5 hover:border-navy">
            <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">{item.label}</p>
            <p className="mt-3 font-data text-3xl text-navy">{counts?.[key] ?? 0}</p>
            <p className="mt-2 text-sm leading-relaxed text-slate">{item.detail}</p>
          </Link>
        ))}
      </section>
      <section className="mt-12">
        <h2 className="text-2xl text-navy">Workspaces</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {links.map((link) => (
            <li key={link.href}><Link href={link.href} className="text-navy underline decoration-gold underline-offset-4">{link.label}</Link></li>
          ))}
        </ul>
      </section>
    </main>
  );
}
