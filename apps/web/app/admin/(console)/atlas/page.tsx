import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { ArchiveMediaList } from "@/components/archive-media-list";
import { ReviewDeathReportForm } from "@/components/review-death-report-form";
import { ReviewEventForm } from "@/components/review-event-form";
import { requireStaffSession } from "@/lib/admin/session";
import { formatStoredDate, type DatePrecision } from "@/lib/archive/input";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Atlas review" };

export default function AdminAtlasPage() {
  return <AdminPage><AdminAtlasSession /></AdminPage>;
}

async function AdminAtlasSession() {
  await requireStaffSession("/admin/atlas");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p>The Atlas review queue is unavailable.</p>;

  const { data: events, error } = await supabase
    .from("life_events")
    .select("id, event_type, title, description, occurred_on, date_precision, place_label, location_kind, location_precision, verification_status, created_at")
    .in("event_type", ["birth", "death_report"])
    .in("verification_status", ["reported", "under_review", "unreviewed"])
    .order("created_at", { ascending: true });
  const { data: deathReports, error: deathReportsError } = await supabase
    .from("death_reports")
    .select("id, relationship_label, occurred_on, date_precision, place_label, location_precision, source_type, source_description, evidence_reference, status, submitted_at")
    .in("status", ["reported", "under_review"])
    .order("submitted_at", { ascending: true });
  const ids = (events ?? []).map((event) => event.id);
  const { data: evidence } = ids.length
    ? await supabase.from("evidence_items").select("id, life_event_id, source_type, source_description, evidence_reference, created_at").in("life_event_id", ids).order("created_at", { ascending: true })
    : { data: [] };

  if (error) return <p role="alert" className="border border-line p-5 text-sm">The Atlas queue could not be loaded. No empty-queue state is shown.</p>;

  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human Atlas</p>
      <h1 className="mt-3 text-4xl text-navy">Birth, death, and evidence review</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Account owners submit birth and death events with evidence. Authorised contacts can also file a third-party death report. Reviewers record a reasoned decision. Approval does not publish an individual record.</p>
      {deathReportsError ? <p className="mt-6 text-sm text-slate">The death-report queue is unavailable until its migration is applied.</p> : null}
      {!events?.length && !deathReports?.length ? <p className="mt-8 border border-line p-6 text-sm">There are no Atlas items awaiting review.</p> : null}

      {deathReports?.length ? (
        <section className="mt-10">
          <h2 className="text-2xl text-navy">Third-party death reports</h2>
          <ul className="mt-5 space-y-6">
            {deathReports.map((report) => (
              <li key={report.id} className="border border-line bg-white p-5">
                <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">Death report · {report.status.replaceAll("_", " ")}</p>
                <h3 className="mt-2 text-xl text-navy">Reported by: {report.relationship_label}</h3>
                <p className="mt-2 text-sm text-slate">{report.place_label ?? "Location not supplied"} · {formatStoredDate(report.date_precision as DatePrecision, report.occurred_on)}</p>
                <p className="mt-4 text-sm leading-relaxed">{report.source_description}</p>
                <ArchiveMediaList parentType="death_report" parentId={report.id} title="Submitted supporting media" />
                <ReviewDeathReportForm reportId={report.id} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {events?.length ? (
        <ul className="mt-8 space-y-6">
          {events.map((event) => (
            <li key={event.id} className="border border-line bg-white p-5">
              <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">{event.event_type === "death_report" ? "Death event" : "Birth event"}</p>
              <h2 className="mt-2 text-xl text-navy">{event.title}</h2>
              <p className="mt-2 text-sm text-slate">{event.place_label ?? "No place label"} · {formatStoredDate(event.date_precision as DatePrecision, event.occurred_on)}</p>
              {event.description ? <p className="mt-4 text-sm leading-relaxed">{event.description}</p> : null}
              <ul className="mt-4 space-y-3">
                {(evidence ?? []).filter((item) => item.life_event_id === event.id).map((item) => (
                  <li key={item.id} className="border-l-2 border-gold/50 pl-3 text-sm">
                    <p className="font-medium text-navy">{item.source_type}</p>
                    <p className="mt-1 leading-relaxed">{item.source_description}</p>
                    <ArchiveMediaList parentType="evidence_item" parentId={item.id} title="Evidence attachments" />
                  </li>
                ))}
              </ul>
              <ReviewEventForm eventId={event.id} />
            </li>
          ))}
        </ul>
      ) : null}
    </main>
  );
}
