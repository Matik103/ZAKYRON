import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminReviewForm } from "@/components/admin/review-form";
import { reviewRights } from "@/lib/admin/actions";
import { requireStaffSession } from "@/lib/admin/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Rights requests" };

export default function AdminRightsPage() {
  return <AdminPage><AdminRightsSession /></AdminPage>;
}

async function AdminRightsSession() {
  await requireStaffSession("/admin/rights");
  const supabase = await createSupabaseServerClient();
  const result = supabase
    ? await supabase.from("archive_rights_requests").select("id, request_type, status, note, created_at").in("status", ["submitted", "under_review"]).order("created_at", { ascending: true })
    : { data: null, error: { message: "unavailable" } };
  if (result.error) return <p role="alert" className="border border-line p-5 text-sm">The rights queue could not be loaded. No empty-queue state is shown.</p>;
  const rows = result.data ?? [];

  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human Archive</p>
      <h1 className="mt-3 text-4xl text-navy">Rights and deletion requests</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Account owners can request deletion of their private archive. A request is stored for review. Completing it here records the decision. It does not erase backups, audit history, or another person&apos;s record.</p>
      {!rows.length ? <p className="mt-8 border border-line p-6 text-sm">No rights requests are waiting for review.</p> : null}
      <ul className="mt-8 space-y-6">
        {rows.map((row) => (
          <li key={row.id} className="border border-line bg-white p-5">
            <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">{row.request_type} · {row.status.replaceAll("_", " ")}</p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{row.note || "No note was supplied."}</p>
            <AdminReviewForm
              action={reviewRights}
              id={row.id}
              decisions={[
                { value: "under_review", label: "Keep under review" },
                { value: "completed", label: "Mark reviewed and completed" },
                { value: "declined", label: "Decline request" },
              ]}
            />
          </li>
        ))}
      </ul>
    </main>
  );
}
