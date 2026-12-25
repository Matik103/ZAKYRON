import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { ArchiveMediaList } from "@/components/archive-media-list";
import { AdminReviewForm } from "@/components/admin/review-form";
import { reviewCorrection } from "@/lib/admin/actions";
import { requireStaffSession } from "@/lib/admin/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Correction requests" };

type CorrectionRow = {
  id: string;
  reason: string;
  status: string;
  created_at: string;
  record_display_name: string | null;
  birth_place_label: string | null;
};

export default function AdminCorrectionsPage() {
  return <AdminPage><AdminCorrectionsSession /></AdminPage>;
}

async function AdminCorrectionsSession() {
  await requireStaffSession("/admin/corrections");
  const supabase = await createSupabaseServerClient();
  const result = supabase ? await supabase.rpc("admin_correction_queue") : { data: null, error: { message: "unavailable" } };
  if (result.error) return <p role="alert" className="border border-line p-5 text-sm">The correction queue could not be loaded. No empty-queue state is shown.</p>;
  const rows = (result.data ?? []) as CorrectionRow[];

  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human Archive</p>
      <h1 className="mt-3 text-4xl text-navy">Correction requests</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Saved human records are locked. Owners submit a correction request instead of editing the record. This queue shows the request and a limited record label. Accepting a request does not by itself rewrite the locked record.</p>
      {!rows.length ? <p className="mt-8 border border-line p-6 text-sm">No correction requests are waiting for review.</p> : null}
      <ul className="mt-8 space-y-6">
        {rows.map((row) => (
          <li key={row.id} className="border border-line bg-white p-5">
            <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">{row.status.replaceAll("_", " ")}</p>
            <h2 className="mt-2 text-xl text-navy">{row.record_display_name || "Unnamed provisional record"}</h2>
            <p className="mt-2 text-sm text-slate">{row.birth_place_label || "Birth place not supplied"}</p>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{row.reason}</p>
            <ArchiveMediaList parentType="correction_request" parentId={row.id} title="Submitted supporting media" />
            <AdminReviewForm
              action={reviewCorrection}
              id={row.id}
              decisions={[
                { value: "under_review", label: "Keep under review" },
                { value: "accepted", label: "Accept request" },
                { value: "declined", label: "Decline request" },
              ]}
            />
          </li>
        ))}
      </ul>
    </main>
  );
}
