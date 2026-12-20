"use client";

import { useActionState, useState } from "react";
import { DATE_PRECISIONS } from "@/lib/archive/input";
import { submitDeathReport } from "@/lib/archive/actions";
import { LocationPicker } from "@/components/location-picker";
import { MediaAttachmentField } from "@/components/media-attachment-field";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2";

export function DeathReportForm() {
  const [message, submit, pending] = useActionState(submitDeathReport, "");
  const [mediaBusy, setMediaBusy] = useState(false);
  return (
    <form action={submit} className="mt-8 max-w-2xl space-y-5 border-t border-line pt-8">
      <label className="block text-sm text-navy">ZAKYRON record code
        <input name="recordCode" required maxLength={36} placeholder="The record code shared by the person or their authorised custodian" className={field} />
      </label>
      <label className="block text-sm text-navy">Your relationship to the person
        <input name="relationship" required maxLength={120} placeholder="For example, daughter, spouse, sibling, or authorised custodian" className={field} />
      </label>
      <label className="block text-sm text-navy">Date precision
        <select name="datePrecision" defaultValue="unknown" className={field}>
          {DATE_PRECISIONS.map((precision) => <option key={precision} value={precision}>{precision}</option>)}
        </select>
      </label>
      <label className="block text-sm text-navy">Date of death <span className="text-slate">(leave empty if unknown; use YYYY, YYYY-MM, or YYYY-MM-DD)</span>
        <input name="occurredOn" maxLength={10} className={field} />
      </label>
      <LocationPicker locationKind="deathplace" locationPrecision="city" enableCoordinates lockLocationKind />
      <fieldset className="space-y-3 border border-line p-4">
        <legend className="px-1 text-sm font-medium text-navy">Evidence and source</legend>
        <label className="block text-sm text-navy">Source type
          <select name="sourceType" className={field}>
            <option value="document">Document</option>
            <option value="institutional_record">Institutional record</option>
            <option value="family_witness">Family or witness account</option>
            <option value="historical_source">Historical source</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="block text-sm text-navy">Describe the source and your basis for reporting
          <textarea name="sourceDescription" required minLength={20} maxLength={2000} rows={4} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
        </label>
        <label className="block text-sm text-navy">Reference or citation <span className="text-slate">(optional)</span>
          <input name="sourceReference" maxLength={500} className={field} />
        </label>
        <MediaAttachmentField parentType="death_report" title="Attach supporting media" help="Attach a relevant photograph, document, audio or video source. All files remain private for reviewer assessment." formPending={pending} submissionMessage={message} onBusyChange={setMediaBusy} />
      </fieldset>
      <p className="text-xs leading-relaxed text-slate">Submitting a report does not change the person&apos;s life status or publish their location. A reviewer must examine the source and make a separate decision. The report may be rejected or require further information.</p>
      <button type="submit" disabled={pending || mediaBusy} className="min-h-12 bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Submitting…" : "Submit private death report"}</button>
      {message ? <p role="status" className="text-sm leading-relaxed text-slate">{message}</p> : null}
    </form>
  );
}
