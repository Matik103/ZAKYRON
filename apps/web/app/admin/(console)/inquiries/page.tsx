import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminReviewForm } from "@/components/admin/review-form";
import { reviewInquiry } from "@/lib/admin/actions";
import { requireStaffSession } from "@/lib/admin/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Correspondence" };

const labels: Record<string, string> = {
  general: "General correspondence",
  research: "Research and scientific collaboration",
  institutional: "Institutional partnership",
  archive: "Human archive and community history",
  governance: "Governance, ethics, and stewardship",
  media: "Media and speaking",
};

export default function AdminInquiriesPage() {
  return <AdminPage><AdminInquiriesSession /></AdminPage>;
}

async function AdminInquiriesSession() {
  await requireStaffSession("/admin/inquiries");
  const supabase = await createSupabaseServerClient();
  const result = supabase
    ? await supabase.from("contact_inquiries").select("id, full_name, email, organisation, inquiry_type, message, status, created_at").in("status", ["new", "reviewing"]).order("created_at", { ascending: true })
    : { data: null, error: { message: "unavailable" } };
  if (result.error) return <p role="alert" className="border border-line p-5 text-sm">The correspondence queue could not be loaded. No empty-queue state is shown.</p>;
  const rows = result.data ?? [];

  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Institution</p>
      <h1 className="mt-3 text-4xl text-navy">Correspondence</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Researchers, institutions, archivists, and the public write through the contact form. Inquiries are stored for review. This channel is not an archive upload path.</p>
      {!rows.length ? <p className="mt-8 border border-line p-6 text-sm">No inquiries are waiting for review.</p> : null}
      <ul className="mt-8 space-y-6">
        {rows.map((row) => (
          <li key={row.id} className="border border-line bg-white p-5">
            <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">{labels[row.inquiry_type] ?? row.inquiry_type} · {row.status}</p>
            <h2 className="mt-2 text-xl text-navy">{row.full_name}</h2>
            <p className="mt-2 text-sm text-slate">{row.email}{row.organisation ? ` · ${row.organisation}` : ""}</p>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{row.message}</p>
            <AdminReviewForm
              action={reviewInquiry}
              id={row.id}
              decisionName="status"
              decisions={[
                { value: "reviewing", label: "Keep under review" },
                { value: "responded", label: "Mark responded" },
                { value: "closed", label: "Close inquiry" },
              ]}
              noteLabel="Internal note"
            />
          </li>
        ))}
      </ul>
    </main>
  );
}
