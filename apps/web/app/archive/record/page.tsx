import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RecordWorkspace } from "@/components/record-workspace";
import { ArchiveMediaList } from "@/components/archive-media-list";
import { ensurePrivateBirthFromRecord } from "@/lib/archive/actions";
import { DATE_PRECISION_LABELS, formatStoredDate, type DatePrecision } from "@/lib/archive/input";
import { atlasGeographyEnabled } from "@/lib/atlas/flags";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Human record",
  description: "How a human record distinguishes a person's account, supporting evidence, uncertainty, and correction.",
};

export default function RecordPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Human record</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">A record is a description of a person, not a verdict on them.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Create the one provisional record this account can hold. After it is saved, the details stay locked. Later changes go through a correction request or ZAKYRON support. The record stays private, self-reported, and separate from legal identity.</p>
      <Suspense fallback={<p className="mt-8 text-sm">Loading your record…</p>}>
        <RecordSession />
      </Suspense>
      <div className="mt-10 max-w-2xl space-y-4 leading-relaxed">
        <p>The human record is the spine of the archive. It is designed to hold the details a person chooses to share about their life, and the status of those facts: told by them, told by someone else, supported by an institution, or drawn from a historical source. Those categories are not a ladder of worth. They are a way of being honest about how something came to be known.</p>
        <p>Birth, place, and life status belong in the record only when there is a clear reason to include them and a way to describe how certain the information is. A provisional record can exist without a government document. It is never presented as legal identity, and ZAKYRON would not issue the certificates that belong to civil authorities.</p>
        <p>People contradict themselves. Families disagree. Documents are wrong. A serious record keeps room for that. A correction must be possible, and the history of an important change should remain visible to the person concerned, without turning their private dispute into a public exhibit.</p>
        <p>What the record is not: a score, a medical chart, a citizenship file, or a complete portrait. No life fits in the fields designed to hold it. The discipline is to stop before the form starts inventing a person.</p>
      </div>
    </main>
  );
}

async function RecordSession() {
  const user = await currentUser();
  const supabase = user ? await createSupabaseServerClient() : null;
  const record = supabase && user
    ? (await supabase.from("human_records").select("id, record_code, display_name, birth_date, birth_date_precision, birth_place_label, life_status, evidence_class, updated_at").eq("owner_user_id", user.id).maybeSingle()).data
    : null;
  if (record) await ensurePrivateBirthFromRecord();
  const corrections = supabase && record
    ? (await supabase.from("correction_requests").select("id, reason, status, created_at").eq("record_id", record.id).order("created_at", { ascending: false })).data ?? []
    : [];
  if (!user) redirect("/account/sign-in?next=%2Farchive%2Frecord");
  return (
        <>
        <RecordWorkspace
          email={user.email ?? "your account"}
          record={record ? {
            recordCode: record.record_code,
            displayName: record.display_name ?? "",
            birthDate: formatStoredDate(record.birth_date_precision as DatePrecision, record.birth_date),
            birthPrecision: DATE_PRECISION_LABELS[record.birth_date_precision as DatePrecision] ?? record.birth_date_precision,
            birthPlace: record.birth_place_label ?? "",
            lifeStatus: record.life_status,
            evidenceClass: record.evidence_class,
            updatedAt: record.updated_at,
          } : null}
          corrections={corrections.map((item) => ({
            id: item.id,
            reason: item.reason,
            status: item.status,
            createdAt: item.created_at,
          }))}
          enableCoordinates={atlasGeographyEnabled()}
        />
        {record ? <ArchiveMediaList parentType="human_record" parentId={record.id} /> : null}
        {corrections.map((item) => <ArchiveMediaList key={item.id} parentType="correction_request" parentId={item.id} title="Correction request attachments" />)}
        </>
  );
}
