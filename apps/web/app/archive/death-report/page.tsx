import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { atlasDeathReportingEnabled, atlasGeographyEnabled } from "@/lib/atlas/flags";
import { currentUser, createSupabaseServerClient } from "@/lib/supabase/server";
import { DeathReportForm } from "@/components/death-report-form";
import { ArchiveMediaList } from "@/components/archive-media-list";

export const metadata: Metadata = { title: "Report a death" };

export default function DeathReportPage() {
  return <Suspense fallback={<p className="text-sm">Loading report access…</p>}><DeathReportSession /></Suspense>;
}

async function DeathReportSession() {
  const user = await currentUser();
  const enabled = atlasDeathReportingEnabled();
  const supabase = user ? await createSupabaseServerClient() : null;
  const { data: reports } = enabled && supabase && user
    ? await supabase.from("death_reports").select("id, status, place_label, submitted_at").eq("reported_by", user.id).order("submitted_at", { ascending: false }).limit(20)
    : { data: [] };
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Private report</p>
      <h1 className="mt-3 text-4xl text-navy">Report a death with care and evidence.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">A report is not a verified death. Use this only when you have a legitimate relationship or authorised role, and the record code was shared with you. Do not submit a report to test whether a record exists.</p>
      {!user ? (
        <p className="mt-8 text-sm"><Link href="/account/sign-in?next=%2Farchive%2Fdeath-report" className="text-navy underline decoration-gold underline-offset-4">Sign in</Link> to submit a private report.</p>
      ) : !enabled ? (
        <p className="mt-8 border border-line p-5 text-sm leading-relaxed">This reporting workflow is not enabled yet. ZAKYRON will open it only after the database migrations, reviewer access, and reporting safeguards are deployed.</p>
      ) : (
        <>
          <DeathReportForm enableCoordinates={atlasGeographyEnabled()} />
          <section className="mt-12 max-w-2xl border-t border-line pt-8">
            <h2 className="text-2xl text-navy">Your submitted reports</h2>
            {!reports?.length ? <p className="mt-3 text-sm text-slate">No reports submitted from this account.</p> : (
              <ul className="mt-4 space-y-3">
                {reports.map((report) => (
                  <li key={report.id} className="flex flex-wrap justify-between gap-3 border border-line bg-white p-4 text-sm">
                    <span>{report.place_label ?? "Location not supplied"} · {report.submitted_at.slice(0, 10)}</span>
                    <span className="text-slate">{report.status.replaceAll("_", " ")}</span>
                    <ArchiveMediaList parentType="death_report" parentId={report.id} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      <div className="mt-10 max-w-2xl space-y-4 leading-relaxed">
        <p>This channel is for a person who has a legitimate relationship or authorised role concerning someone whose ZAKYRON record already exists. The record code must be shared by the person or their authorised custodian. It is not a public search tool.</p>
        <p>A report is not a verified death. It does not immediately change the person&apos;s life status, notify the public, or publish a map marker. An authorised reviewer must examine the submitted source and record a decision. The exact location and source remain private.</p>
        <p>Do not submit a report based on rumour, speculation, or an attempt to test whether a record exists. Submissions are rate-limited and false reports may cause harm.</p>
      </div>
    </main>
  );
}
