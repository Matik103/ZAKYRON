"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { attachRecordMedia } from "@/lib/archive/actions";
import { MediaAttachmentField } from "@/components/media-attachment-field";

export function LibraryWorkspace({
  hasRecord,
  mediaConsentGranted,
}: {
  hasRecord: boolean;
  mediaConsentGranted: boolean;
}) {
  const [message, save, pending] = useActionState(attachRecordMedia, "");
  const [busy, setBusy] = useState(false);

  if (!hasRecord) {
    return (
      <aside className="mt-8 max-w-2xl border border-line bg-white px-5 py-4 text-sm leading-relaxed">
        <p className="font-medium text-navy">Create your record first</p>
        <p className="mt-2">Private files are kept with the one provisional record this account can hold.</p>
        <p className="mt-4"><Link href="/archive/record" className="inline-flex min-h-11 items-center bg-navy px-4 text-ivory">Create your record</Link></p>
      </aside>
    );
  }

  if (!mediaConsentGranted) {
    return (
      <aside className="mt-8 max-w-2xl border border-line bg-white px-5 py-4 text-sm leading-relaxed">
        <p className="font-medium text-navy">Media consent is off</p>
        <p className="mt-2">Photographs, recordings, and documents stay closed until you grant the separate media permission. Nothing is uploaded by opening this page.</p>
        <p className="mt-4"><Link href="/archive/consent" className="inline-flex min-h-11 items-center bg-navy px-4 text-ivory">Review consent</Link></p>
      </aside>
    );
  }

  return (
    <form action={save} className="mt-8 max-w-2xl space-y-4">
      <MediaAttachmentField
        parentType="human_record"
        title="Add a private file"
        help="Photographs, documents, audio, and video stay private. Each file can be up to 50 MB."
        formPending={pending}
        submissionMessage={message}
        onBusyChange={setBusy}
      />
      <button type="submit" disabled={pending || busy} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Saving…" : "Save to personal archive"}</button>
      {message ? <p role="status" className="text-sm leading-relaxed">{message}</p> : null}
    </form>
  );
}
