"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { DATE_PRECISIONS } from "@/lib/archive/input";
import { attachRecordMedia, requestCorrection, saveRecord } from "@/lib/archive/actions";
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
  const [mediaMessage, saveMedia, mediaPending] = useActionState(attachRecordMedia, "");
  const [correction, submitCorrection, correctionPending] = useActionState(requestCorrection, "");
  const [recordMediaBusy, setRecordMediaBusy] = useState(false);
  const [lockedMediaBusy, setLockedMediaBusy] = useState(false);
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
      <p className="mt-4 text-sm leading-relaxed">This record is self-reported. It is not identity verification, and it is not published. Life status, evidence class, the record code, and ownership are set by the archive. After the record is created, its details stay locked. Contact ZAKYRON or submit a correction request to change them.</p>
      {record ? (
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-slate">Record code</dt><dd className="font-data">{record.recordCode}</dd></div>
          <div><dt className="text-slate">Life status</dt><dd>Living, as recorded at creation</dd></div>
          <div><dt className="text-slate">Evidence class</dt><dd>Provisional, self-reported</dd></div>
          <div><dt className="text-slate">Last saved</dt><dd className="font-data">{record.updatedAt.slice(0, 10)}</dd></div>
          <div><dt className="text-slate">Name on this record</dt><dd>{record.displayName || "Not provided"}</dd></div>
          <div><dt className="text-slate">Birth date</dt><dd>{record.birthDate ? `${record.birthDate} (${record.birthPrecision})` : "Unknown"}</dd></div>
          <div className="sm:col-span-2"><dt className="text-slate">Place label</dt><dd>{record.birthPlace || "Not provided"}</dd></div>
        </dl>
      ) : <p className="mt-4 text-sm">You do not have a record yet. The form below creates the only one this account can hold. After it is saved, the details stay locked.</p>}
      {record ? (
        <aside className="mt-6 border border-line bg-white px-4 py-4 text-sm leading-relaxed">
          <p className="font-medium text-navy">This record is locked</p>
          <p className="mt-2">The saved name, birth date, and place cannot be edited here. Submit a correction request below, or contact <a className="text-navy underline decoration-gold underline-offset-4" href="mailto:support@zakyron.org">support@zakyron.org</a>.</p>
        </aside>
      ) : (
        <form action={save} className="mt-6 space-y-5">
          <label className="block text-sm text-navy">
            Name to show on this record <span className="text-slate">(optional)</span>
            <input name="displayName" maxLength={120} defaultValue="" autoComplete="name" className={field} />
          </label>
          <label className="block text-sm text-navy">
            How precise is the birth date?
            <select name="birthPrecision" defaultValue="unknown" className={field}>
              {DATE_PRECISIONS.map((precision) => <option key={precision} value={precision}>{precision}</option>)}
            </select>
          </label>
          <label className="block text-sm text-navy">
            Birth date <span className="text-slate">(leave empty if unknown; use YYYY, YYYY-MM, or YYYY-MM-DD)</span>
            <input name="birthDate" defaultValue="" maxLength={10} className={field} />
          </label>
          <label className="block text-sm text-navy">
            Place label <span className="text-slate">(optional, not an address)</span>
            <input name="birthPlace" maxLength={160} defaultValue="" className={field} />
          </label>
          <MediaAttachmentField parentType="human_record" title="Add media to your human record" help="Add photographs, documents, audio or video that you want preserved with your private record." formPending={pending} submissionMessage={message} onBusyChange={setRecordMediaBusy} />
          <button type="submit" disabled={pending || recordMediaBusy} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Saving…" : "Create record"}</button>
          {message ? <p role="status" className="text-sm leading-relaxed">{message}</p> : null}
        </form>
      )}
      {record ? (
        <form action={saveMedia} className="mt-8 space-y-4">
          <MediaAttachmentField parentType="human_record" title="Add private media to this locked record" help="Files stay private. Adding media does not change the locked record details." formPending={mediaPending} submissionMessage={mediaMessage} onBusyChange={setLockedMediaBusy} />
          <button type="submit" disabled={mediaPending || lockedMediaBusy} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">{mediaPending ? "Saving…" : "Save private media"}</button>
          {mediaMessage ? <p role="status" className="text-sm leading-relaxed">{mediaMessage}</p> : null}
        </form>
      ) : null}
      {record ? (
        <p className="mt-6 flex flex-wrap gap-3 text-sm">
          <Link href="/archive/timeline" className="inline-flex min-h-11 items-center border border-navy px-4 text-navy">Add a timeline event</Link>
          <Link href="/archive/library" className="inline-flex min-h-11 items-center border border-navy px-4 text-navy">Open personal archive</Link>
          <Link href="/archive/consent" className="inline-flex min-h-11 items-center border border-navy px-4 text-navy">Review consent</Link>
          <Link href="/archive/rights" className="inline-flex min-h-11 items-center border border-navy px-4 text-navy">Export or request deletion</Link>
        </p>
      ) : null}
      {record ? (
        <form action={submitCorrection} className="mt-10 space-y-4 border-t border-line pt-8">
          <h2 className="text-2xl text-navy">Request a correction</h2>
          <p className="text-sm leading-relaxed">A request is recorded for review. Submitting it does not change the record, verify a fact, or decide the outcome. You can also write to <a className="text-navy underline decoration-gold underline-offset-4" href="mailto:support@zakyron.org">support@zakyron.org</a>.</p>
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
