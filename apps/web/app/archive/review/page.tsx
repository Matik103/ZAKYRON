import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { staffMayReviewAtlas } from "@/lib/admin/session";
import { currentUser, createSupabaseServerClient } from "@/lib/supabase/server";
import { ReviewEventForm } from "@/components/review-event-form";
import { ReviewDeathReportForm } from "@/components/review-death-report-form";
import { ArchiveMediaList } from "@/components/archive-media-list";
import { formatStoredDate, type DatePrecision } from "@/lib/archive/input";

export const metadata: Metadata = { title: "Atlas event review" };

export default function AtlasReviewPage() {
  return <Suspense fallback={<p className="text-sm">Loading restricted review queue…</p>}><AtlasReviewSession /></Suspense>;
}

async function AtlasReviewSession() {
  const user = await currentUser();
  if (!user || !(await staffMayReviewAtlas())) notFound();
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();
  const { data: events, error } = await supabase
    .from("life_events")
    .select("id, event_type, title, description, occurred_on, date_precision, place_label, location_kind, location_precision, verification_status, created_at")
    .in("event_type", ["birth", "death_report"])
    .in("verification_status", ["reported", "under_review", "unreviewed"])
    .order("created_at", { ascending: true });
  if (error) return <main><h1 className="text-3xl text-navy">Review queue unavailable</h1><p className="mt-3 text-sm text-slate">The Atlas review schema may not yet be installed.</p></main>;
  const { data: deathReports, error: deathReportsError } = await supabase
    .from("death_reports")
    .select("id, relationship_label, occurred_on, date_precision, place_label, location_precision, source_type, source_description, evidence_reference, status, submitted_at")
    .in("status", ["reported", "under_review"])
    .order("submitted_at", { ascending: true });
  const ids = (events ?? []).map((event) => event.id);
  const { data: evidence } = ids.length
    ? await supabase.from("evidence_items").select("id, life_event_id, source_type, source_description, evidence_reference, created_at").in("life_event_id", ids).order("created_at", { ascending: true })
    : { data: [] };
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Restricted operations</p>
      <h1 className="mt-3 text-4xl text-navy">Atlas event review</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">This queue is available only to accounts explicitly granted the Atlas reviewer claim. Reviewers must examine the submitted source, record a reasoned decision, and preserve uncertainty. Approval does not publish an individual record; only privacy-protected aggregates may enter the public Atlas.</p>
      <p className="mt-4 text-sm text-slate">{(events?.length ?? 0) + (deathReports?.length ?? 0)} report(s) awaiting a final decision.</p>
      {!events?.length && !deathReports?.length ? <p className="mt-8 border border-line p-6 text-sm">There are no events awaiting review.</p> : null}
      {deathReportsError ? <p className="mt-6 text-sm text-slate">The death-report queue is unavailable until its migration is applied.</p> : null}
      {deathReports?.length ? (
        <section className="mt-10">
          <h2 className="text-2xl text-navy">Third-party death reports</h2>
          <ul className="mt-5 space-y-6">
            {deathReports.map((report) => (
              <li key={report.id} className="border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">Death report</p>
                    <h3 className="mt-2 text-xl text-navy">Reported by: {report.relationship_label}</h3>
                    <p className="mt-2 text-sm text-slate">{report.place_label ?? "Location not supplied"} · {formatStoredDate(report.date_precision as DatePrecision, report.occurred_on)} · {report.location_precision} precision</p>
                  </div>
                  <span className="border border-gold/60 px-3 py-1 text-xs text-gold-deep">{report.status.replaceAll("_", " ")}</span>
                </div>
                <p className="mt-4 text-sm leading-relaxed">{report.source_description}</p>
                <p className="mt-2 text-xs text-slate">Source type: {report.source_type}</p>
                {report.evidence_reference ? <p className="mt-2 break-all text-xs text-slate">Reference: {report.evidence_reference}</p> : null}
                <ArchiveMediaList parentType="death_report" parentId={report.id} title="Submitted supporting media" />
                <ReviewDeathReportForm reportId={report.id} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {!events?.length ? null : (
        <ul className="mt-8 space-y-6">
          {events.map((event) => (
            <li key={event.id} className="border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">{event.event_type === "death_report" ? "Death report" : "Birth event"}</p>
                  <h2 className="mt-2 text-xl text-navy">{event.title}</h2>
                  <p className="mt-2 text-sm text-slate">{event.place_label ?? "No place label"} · {formatStoredDate(event.date_precision as DatePrecision, event.occurred_on)} · {event.location_kind ?? "event_place"} · {event.location_precision ?? "unknown"} precision</p>
                </div>
                <span className="border border-gold/60 px-3 py-1 text-xs text-gold-deep">{event.verification_status}</span>
              </div>
              {event.description ? <p className="mt-4 text-sm leading-relaxed">{event.description}</p> : null}
              <h3 className="mt-5 text-sm font-medium text-navy">Submitted evidence sources</h3>
              <ul className="mt-2 space-y-3">
                {(evidence ?? []).filter((item) => item.life_event_id === event.id).map((item) => (
                  <li key={item.id} className="border-l-2 border-gold/50 pl-3 text-sm">
                    <p className="font-medium text-navy">{item.source_type}</p>
                    <p className="mt-1 leading-relaxed">{item.source_description}</p>
                    {item.evidence_reference ? <p className="mt-1 break-all text-xs text-slate">Reference: {item.evidence_reference}</p> : null}
                    <ArchiveMediaList parentType="evidence_item" parentId={item.id} title="Evidence attachments" />
                  </li>
                ))}
                {!(evidence ?? []).some((item) => item.life_event_id === event.id) ? <li className="text-sm text-slate">No evidence source has been submitted.</li> : null}
              </ul>
              <ReviewEventForm eventId={event.id} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
