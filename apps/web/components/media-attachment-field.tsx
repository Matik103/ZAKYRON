"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  createArchiveMediaUpload,
  deleteUnattachedArchiveMedia,
} from "@/lib/archive/media-actions";
import { inferMediaMime, mediaFieldShouldReset } from "@/lib/archive/media-content";
import type { ArchiveMediaParent } from "@/lib/archive/media-types";

type Attachment = { path: string; name: string; mimeType: string; byteSize: number };

const ACCEPTED = "image/*,video/*,audio/*,application/pdf";
const MAX_BYTES = 50 * 1024 * 1024;

function readableSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function MediaAttachmentField({
  parentType,
  title = "Add photos, videos, audio, or documents",
  help = "Files stay private and are attached to this submission. Each file can be up to 50 MB.",
  maxFiles = 8,
  formPending = false,
  submissionMessage = "",
  onBusyChange,
}: {
  parentType: ArchiveMediaParent;
  title?: string;
  help?: string;
  maxFiles?: number;
  formPending?: boolean;
  submissionMessage?: string;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [message, setMessage] = useState("");
  const [canRetry, setCanRetry] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const retryFilesRef = useRef<File[]>([]);
  const previousPendingRef = useRef(false);
  useEffect(() => {
    if (previousPendingRef.current && !formPending && mediaFieldShouldReset(submissionMessage)) {
      setAttachments([]);
      retryFilesRef.current = [];
      setCanRetry(false);
      setMessage("");
    }
    previousPendingRef.current = formPending;
  }, [formPending, submissionMessage]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!busy && !recording) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy, recording]);
  useEffect(() => () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  async function uploadFiles(files: File[]) {
    if (!files.length) return;
    if (attachments.length + files.length > maxFiles) {
      setMessage(`You can attach up to ${maxFiles} files to one submission.`);
      return;
    }
    setBusy(true);
    onBusyChange?.(true);
    setMessage("");
    const added: Attachment[] = [];
    try {
      for (const file of files) {
        if (file.size <= 0 || file.size > MAX_BYTES) {
          throw new Error(`${file.name}: each file must be smaller than 50 MB.`);
        }
        const mimeType = inferMediaMime(file.name, file.type || "application/octet-stream");
        const prepared = await createArchiveMediaUpload({
          parentType,
          fileName: file.name,
          mimeType,
          byteSize: file.size,
        });
        if ("error" in prepared) throw new Error(prepared.error);
        const client = createClient(prepared.url, prepared.anonKey, {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "zakyron-media-upload" },
        });
        const { error } = await client.storage
          .from("human-archive-private")
          .uploadToSignedUrl(prepared.path, prepared.token, file, {
            contentType: mimeType,
            cacheControl: "3600",
            upsert: false,
          });
        if (error) {
          await deleteUnattachedArchiveMedia(prepared.path);
          throw new Error(`${file.name}: upload failed. Please try again.`);
        }
        added.push({
          path: prepared.path,
          name: file.name.slice(0, 240),
          mimeType,
          byteSize: file.size,
        });
      }
      retryFilesRef.current = [];
      setCanRetry(false);
      setAttachments((current) => [...current, ...added]);
      setMessage(added.length === 1 ? "File uploaded and ready to attach." : `${added.length} files uploaded and ready to attach.`);
    } catch (error) {
      if (added.length) await Promise.all(added.map((item) => deleteUnattachedArchiveMedia(item.path)));
      retryFilesRef.current = files;
      setCanRetry(files.length > 0);
      setMessage(error instanceof Error ? error.message : "The media upload could not be completed.");
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  async function startAudioRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMessage("Audio recording is not supported in this browser. You can still choose an audio file.");
      return;
    }
    onBusyChange?.(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4"
          : MediaRecorder.isTypeSupported("audio/ogg;codecs=opus") ? "audio/ogg;codecs=opus" : "";
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
        const file = new File([blob], `voice-note-${new Date().toISOString().replace(/[:.]/g, "-")}.${extension}`, { type: blob.type });
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        setRecording(false);
        void uploadFiles([file]);
      };
      recorder.start();
      setRecording(true);
      setMessage("Recording audio. Select Stop recording when you are finished.");
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;
      setRecording(false);
      onBusyChange?.(false);
      setMessage("Microphone access was not granted or recording could not start. You can still choose an existing audio file.");
    }
  }

  function stopAudioRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }

  async function removeAttachment(item: Attachment) {
    setAttachments((current) => current.filter((entry) => entry.path !== item.path));
    await deleteUnattachedArchiveMedia(item.path);
    setMessage("Attachment removed.");
  }

  return (
    <fieldset className="archive-media-field min-w-0 space-y-3 border border-line bg-[#fbfaf7] p-4">
      <legend className="px-1 text-sm font-medium text-navy">{title}</legend>
      <p className="text-xs leading-relaxed text-slate">{help}</p>
      <input type="hidden" name="mediaAttachments" value={JSON.stringify(attachments)} />
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center border border-navy px-3 text-sm text-navy hover:bg-navy/5">
          Choose media
          <input type="file" accept={ACCEPTED} multiple className="sr-only" disabled={busy || recording || formPending} onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            void uploadFiles(files);
          }} />
        </label>
        <label className="inline-flex min-h-11 cursor-pointer items-center border border-navy px-3 text-sm text-navy hover:bg-navy/5">
          Take photo
          <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy || recording || formPending} onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            void uploadFiles(files);
          }} />
        </label>
        <label className="inline-flex min-h-11 cursor-pointer items-center border border-navy px-3 text-sm text-navy hover:bg-navy/5">
          Record video
          <input type="file" accept="video/*" capture="environment" className="sr-only" disabled={busy || recording || formPending} onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            void uploadFiles(files);
          }} />
        </label>
        {recording ? (
          <button type="button" onClick={stopAudioRecording} className="min-h-11 border border-red-700 px-3 text-sm text-red-800">Stop recording</button>
        ) : (
          <button type="button" onClick={() => void startAudioRecording()} disabled={busy || formPending || attachments.length >= maxFiles} className="min-h-11 border border-navy px-3 text-sm text-navy disabled:opacity-50">Record audio</button>
        )}
      </div>
      {busy ? <p role="status" aria-live="polite" className="text-xs text-navy">Uploading securely… keep this form open.</p> : null}
      {attachments.length ? (
        <ul className="space-y-2">
          {attachments.map((item) => (
            <li key={item.path} className="flex min-w-0 items-center justify-between gap-3 border border-line bg-white px-3 py-2 text-xs">
              <span className="min-w-0 truncate text-navy">{item.name} <span className="text-slate">· {readableSize(item.byteSize)}</span></span>
              <button type="button" onClick={() => void removeAttachment(item)} disabled={busy || recording || formPending} className="min-h-9 shrink-0 px-2 text-navy underline underline-offset-2">Remove</button>
            </li>
          ))}
        </ul>
      ) : null}
      {message ? <p role="status" aria-live="polite" className="text-xs leading-relaxed text-slate">{message}</p> : null}
      {canRetry && !busy ? (
        <button type="button" onClick={() => void uploadFiles(retryFilesRef.current)} disabled={recording || formPending} className="min-h-11 border border-navy px-3 text-sm text-navy disabled:opacity-50">Retry upload</button>
      ) : null}
      <p className="text-[11px] leading-relaxed text-slate">Camera and microphone are requested only when you choose those actions. Do not upload another person&apos;s private material without appropriate permission.</p>
    </fieldset>
  );
}
