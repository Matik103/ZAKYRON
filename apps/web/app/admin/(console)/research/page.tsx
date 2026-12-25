import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminReviewForm } from "@/components/admin/review-form";
import { reviewResearch } from "@/lib/admin/actions";
import { requireStaffSession } from "@/lib/admin/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Research access" };

export default function AdminResearchPage() {
  return <AdminPage><AdminResearchSession /></AdminPage>;
}

async function AdminResearchSession() {
  await requireStaffSession("/admin/research");
  const supabase = await createSupabaseServerClient();
  const result = supabase
    ? await supabase.from("research_access_requests").select("id, institution, project_title, purpose, requested_data_scope, status, submitted_at").in("status", ["submitted", "under_review"]).order("submitted_at", { ascending: true })
    : { data: null, error: { message: "unavailable" } };
  if (result.error) return <p role="alert" className="border border-line p-5 text-sm">The research-access queue could not be loaded. No empty-queue state is shown.</p>;
  const rows = result.data ?? [];

  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Research</p>
      <h1 className="mt-3 text-4xl text-navy">Research access requests</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Researchers can be recorded here when an access request is stored. Approval does not open identifiable human records, public identity search, or unrestricted family access.</p>
      {!rows.length ? <p className="mt-8 border border-line p-6 text-sm">No research-access requests are waiting for review.</p> : null}
      <ul className="mt-8 space-y-6">
        {rows.map((row) => (
          <li key={row.id} className="border border-line bg-white p-5">
            <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">{row.status.replaceAll("_", " ")}</p>
            <h2 className="mt-2 text-xl text-navy">{row.project_title}</h2>
            <p className="mt-2 text-sm text-slate">{row.institution}</p>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{row.purpose}</p>
            <AdminReviewForm
              action={reviewResearch}
              id={row.id}
              decisions={[
                { value: "under_review", label: "Keep under review" },
                { value: "approved", label: "Approve request" },
                { value: "declined", label: "Decline request" },
              ]}
              requireNote={false}
            />
          </li>
        ))}
      </ul>
    </main>
  );
}
