"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { DATE_PRECISIONS } from "@/lib/archive/input";
import { requestCorrection, saveRecord } from "@/lib/archive/actions";
import { signOut } from "@/lib/auth/actions";
import { MediaAttachmentField } from "@/components/media-attachment-field";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2";

export function RecordWorkspace({
  email,
  record,
  corrections = [],
}: {
  email: string;
  record: {
    recordCode: string;
    displayName: string;
    birthDate: string;
    birthPrecision: string;
    birthPlace: string;
    lifeStatus: string;
    evidenceClass: string;
    updatedAt: string;
  } | null;
  corrections?: Array<{ id: string; reason: string; status: string; createdAt: string }>;
}) {
  const [message, save, pending] = useActionState(saveRecord, "");
  const [correction, submitCorrection, correctionPending] = useActionState(requestCorrection, "");
  const [recordMediaBusy, setRecordMediaBusy] = useState(false);
  const [correctionMediaBusy, setCorrectionMediaBusy] = useState(false);
  return (
    <section className="mt-10 max-w-2xl border-t border-line pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl text-navy">{record ? "Your provisional record" : "Create your provisional record"}</h2>
          <p className="mt-2 text-sm text-slate">Signed in as {email}</p>
        </div>
        <form action={signOut}>
          <button type="submit" className="min-h-11 border border-navy px-4 text-sm text-navy">Sign out</button>
        </form>
      </div>
      <p className="mt-4 text-sm leading-relaxed">This record is self-reported. It is not identity verification, and it is not published. Life status, evidence class, the record code, and ownership are set by the archive. You cannot change them here.</p>
      {record ? (
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-slate">Record code</dt><dd className="font-data">{record.recordCode}</dd></div>
          <div><dt className="text-slate">Life status</dt><dd>Living, as recorded at creation</dd></div>
          <div><dt className="text-slate">Evidence class</dt><dd>Provisional, self-reported</dd></div>
          <div><dt className="text-slate">Last saved</dt><dd className="font-data">{record.updatedAt.slice(0, 10)}</dd></div>
        </dl>
      ) : <p className="mt-4 text-sm">You do not have a record yet. The form below creates the only one this account can hold.</p>}
      <form action={save} className="mt-6 space-y-5">
        <label className="block text-sm text-navy">
          Name to show on this record <span className="text-slate">(optional)</span>
          <input name="displayName" maxLength={120} defaultValue={record?.displayName ?? ""} autoComplete="name" className={field} />
        </label>
        <label className="block text-sm text-navy">
          How precise is the birth date?
          <select name="birthPrecision" defaultValue={record?.birthPrecision ?? "unknown"} className={field}>
            {DATE_PRECISIONS.map((precision) => <option key={precision} value={precision}>{precision}</option>)}
          </select>
        </label>
        <label className="block text-sm text-navy">
          Birth date <span className="text-slate">(leave empty if unknown; use YYYY, YYYY-MM, or YYYY-MM-DD)</span>
          <input name="birthDate" defaultValue={record?.birthDate ?? ""} maxLength={10} className={field} />
        </label>
        <label className="block text-sm text-navy">
          Place label <span className="text-slate">(optional, not an address)</span>
          <input name="birthPlace" maxLength={160} defaultValue={record?.birthPlace ?? ""} className={field} />
        </label>
        <MediaAttachmentField parentType="human_record" title="Add media to your human record" help="Add photographs, documents, audio or video that you want preserved with your private record." formPending={pending} submissionMessage={message} onBusyChange={setRecordMediaBusy} />
        <button type="submit" disabled={pending || recordMediaBusy} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Saving…" : record ? "Save changes" : "Create record"}</button>
        {message ? <p role="status" className="text-sm leading-relaxed">{message}</p> : null}
      </form>
      {record ? (
        <p className="mt-6 flex flex-wrap gap-3 text-sm">
          <Link href="/archive/timeline" className="inline-flex min-h-11 items-center border border-navy px-4 text-navy">Add a timeline event</Link>
          <Link href="/archive/consent" className="inline-flex min-h-11 items-center border border-navy px-4 text-navy">Review consent</Link>
          <Link href="/archive/rights" className="inline-flex min-h-11 items-center border border-navy px-4 text-navy">Export or request deletion</Link>
        </p>
      ) : null}
      {record ? (
        <form action={submitCorrection} className="mt-10 space-y-4 border-t border-line pt-8">
          <h2 className="text-2xl text-navy">Request a correction</h2>
          <p className="text-sm leading-relaxed">A request is recorded for review. Submitting it does not change the record, verify a fact, or decide the outcome.</p>
          <label className="block text-sm text-navy">
            What should be reviewed?
            <textarea name="reason" required minLength={20} maxLength={2000} rows={5} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
          </label>
          <MediaAttachmentField parentType="correction_request" title="Attach supporting material" help="Add a photograph, document, audio or video file that helps explain the correction." formPending={correctionPending} submissionMessage={correction} onBusyChange={setCorrectionMediaBusy} />
          <button type="submit" disabled={correctionPending || correctionMediaBusy} className="inline-flex min-h-12 items-center border border-navy px-6 text-sm text-navy disabled:opacity-60">{correctionPending ? "Submitting…" : "Submit correction request"}</button>
          {correction ? <p role="status" className="text-sm leading-relaxed">{correction}</p> : null}
        </form>
      ) : null}
      {record ? (
        <section className="mt-8">
          <h2 className="text-2xl text-navy">Your correction requests</h2>
          {corrections.length === 0 ? <p className="mt-3 text-sm text-slate">No correction request has been recorded for this record.</p> : (
            <ul className="mt-4 space-y-3">
              {corrections.map((item) => (
                <li key={item.id} className="border border-line bg-white px-4 py-3 text-sm">
                  <p className="font-medium text-navy">{item.status.replaceAll("_", " ")}</p>
                  <p className="mt-1 text-slate">{item.createdAt.slice(0, 10)}</p>
                  <p className="mt-2 leading-relaxed">{item.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </section>
  );
}
