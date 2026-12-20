"use client";

import { useActionState, useState } from "react";
import { DATE_PRECISIONS, EVENT_TYPES, formatStoredDate, type DatePrecision } from "@/lib/archive/input";
import { deleteEvent, saveEvent, submitEventEvidence } from "@/lib/archive/actions";
import { LocationPicker } from "@/components/location-picker";
import { MediaAttachmentField } from "@/components/media-attachment-field";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2";

export type TimelineEvent = {
  id: string;
  eventType: string;
  title: string;
  description: string;
  occurredOn: string;
  datePrecision: DatePrecision;
  place: string;
  latitude?: number | null;
  longitude?: number | null;
  locationKind?: string;
  locationPrecision?: string;
  media?: Array<{ id: string; name: string; byteSize: number; url: string }>;
};

export function TimelineWorkspace({ events, notice, allowDeathReports, enableCoordinates }: { events: TimelineEvent[]; notice?: string; allowDeathReports: boolean; enableCoordinates: boolean }) {
  const [message, save, pending] = useActionState(saveEvent, "");
  return (
    <section className="mt-10 max-w-2xl border-t border-line pt-8">
      <h2 className="text-2xl text-navy">Private events</h2>
      <p className="mt-2 text-sm leading-relaxed">Events stay private and self-confirmed. An unknown date is stored as unknown. A year or month is not turned into a claimed day.</p>
      {notice ? <p role="status" className="mt-4 text-sm">{notice}</p> : null}
      {events.length === 0 ? <p className="mt-6 text-sm">No events yet.</p> : (
        <ul className="mt-6 space-y-6">
          {events.map((event) => (
            <li key={event.id} className="border border-line bg-white p-4">
              <p className="font-medium text-navy">{event.title}</p>
              <p className="mt-1 text-sm text-slate">{event.eventType === "death_report" ? "Death reported — under review" : event.eventType} · {formatStoredDate(event.datePrecision, event.occurredOn || null)}{event.place ? ` · ${event.place}` : ""}</p>
              {event.description ? <p className="mt-2 text-sm leading-relaxed">{event.description}</p> : null}
              {event.media?.length ? (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-gold-deep">Attached media</p>
                  <ul className="mt-2 space-y-2">
                    {event.media.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0 truncate text-navy">{item.name}</span><a href={item.url} target="_blank" rel="noreferrer" className="min-h-9 shrink-0 border border-navy px-3 py-2 text-xs text-navy underline underline-offset-2">Open file</a></li>)}
                  </ul>
                </div>
              ) : null}
              <p className="mt-2 text-xs text-slate">{event.eventType === "death_report" ? "Reported · Under review · Private" : "Self-confirmed · Private"}</p>
              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-navy">Edit this event</summary>
                <EventFields action={save} pending={pending} event={event} allowDeathReports={allowDeathReports} enableCoordinates={enableCoordinates} submissionMessage={message} />
              </details>
              <EvidenceFields eventId={event.id} />
              <form action={deleteEvent} className="mt-3 flex flex-wrap items-center gap-3">
                <input type="hidden" name="eventId" value={event.id} />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="confirm" value="yes" /> Remove this event</label>
                <button type="submit" className="min-h-11 border border-navy px-3 text-sm text-navy">Delete</button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <h2 className="mt-10 text-2xl text-navy">Add an event</h2>
      <EventFields action={save} pending={pending} allowDeathReports={allowDeathReports} enableCoordinates={enableCoordinates} submissionMessage={message} />
      {message ? <p role="status" className="mt-4 text-sm leading-relaxed">{message}</p> : null}
    </section>
  );
}

function EventFields({
  action,
  pending,
  event,
  allowDeathReports,
  enableCoordinates,
  submissionMessage,
}: {
  action: (formData: FormData) => void | Promise<void>;
  pending: boolean;
  event?: TimelineEvent;
  allowDeathReports: boolean;
  enableCoordinates: boolean;
  submissionMessage: string;
}) {
  const [mediaBusy, setMediaBusy] = useState(false);
  return (
    <form action={action} className="mt-4 space-y-4">
      {event ? <input type="hidden" name="eventId" value={event.id} /> : null}
      <label className="block text-sm text-navy">Type
        <select name="eventType" defaultValue={event?.eventType ?? "other"} className={field}>
          {EVENT_TYPES.filter((type) => type !== "death_report" || allowDeathReports || event?.eventType === "death_report").map((type) => <option key={type} value={type}>{type === "death_report" ? "Death reported — requires authorised review" : type}</option>)}
        </select>
      </label>
      <label className="block text-sm text-navy">Title
        <input name="title" required maxLength={160} defaultValue={event?.title ?? ""} className={field} />
      </label>
      <label className="block text-sm text-navy">What happened <span className="text-slate">(optional)</span>
        <textarea name="description" maxLength={4000} rows={4} defaultValue={event?.description ?? ""} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
      </label>
      <label className="block text-sm text-navy">Date precision
        <select name="datePrecision" defaultValue={event?.datePrecision ?? "unknown"} className={field}>
          {DATE_PRECISIONS.map((precision) => <option key={precision} value={precision}>{precision}</option>)}
        </select>
      </label>
      <label className="block text-sm text-navy">Date <span className="text-slate">(empty if unknown)</span>
        <input name="occurredOn" maxLength={10} defaultValue={event?.occurredOn ?? ""} className={field} />
      </label>
      <LocationPicker
        place={event?.place ?? ""}
        latitude={event?.latitude ?? null}
        longitude={event?.longitude ?? null}
        locationKind={event?.locationKind ?? (event?.eventType === "birth" ? "birthplace" : event?.eventType === "death_report" ? "deathplace" : "event_place")}
        locationPrecision={event?.locationPrecision ?? "city"}
        enableCoordinates={enableCoordinates}
      />
      <MediaAttachmentField parentType="life_event" title="Add photos, video or audio to this event" formPending={pending} submissionMessage={submissionMessage} onBusyChange={setMediaBusy} />
      <button type="submit" disabled={pending || mediaBusy} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Saving…" : event ? "Save event" : "Add event"}</button>
    </form>
  );
}

function EvidenceFields({ eventId }: { eventId: string }) {
  const [message, submit, pending] = useActionState(submitEventEvidence, "");
  const [mediaBusy, setMediaBusy] = useState(false);
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-sm text-navy">Add an evidence source</summary>
      <form action={submit} className="mt-3 space-y-3 border-l-2 border-gold/50 pl-4">
        <input type="hidden" name="eventId" value={eventId} />
        <label className="block text-sm text-navy">Source type
          <select name="sourceType" className={field}>
            <option value="document">Document</option>
            <option value="institutional_record">Institutional record</option>
            <option value="family_witness">Family or witness account</option>
            <option value="historical_source">Historical source</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="block text-sm text-navy">Describe the source
          <textarea name="sourceDescription" required minLength={20} maxLength={2000} rows={3} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
        </label>
        <label className="block text-sm text-navy">Reference or citation <span className="text-slate">(optional)</span>
          <input name="sourceReference" maxLength={500} className={field} />
        </label>
        <MediaAttachmentField parentType="evidence_item" title="Attach supporting evidence" help="Add a scan, photograph, audio or video source for this event. Files stay private until reviewed." formPending={pending} submissionMessage={message} onBusyChange={setMediaBusy} />
        <button type="submit" disabled={pending || mediaBusy} className="min-h-11 border border-navy px-4 text-sm text-navy disabled:opacity-60">{pending ? "Submitting…" : "Submit source"}</button>
        {message ? <p role="status" className="text-xs text-slate">{message}</p> : null}
      </form>
    </details>
  );
}
