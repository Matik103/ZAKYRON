"use client";

import { useState } from "react";

type Item = { item_type: string; title: string; description?: string | null; occurred_on?: string | null; mime_type?: string | null; url?: string | null };
type Payload = { recipient_name?: string; record_display_name?: string | null; notice?: string; items?: Item[]; error?: string };

export function LegacyAccessClient({ token }: { token: string }) {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function openRelease() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/archive/legacy/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !Array.isArray(result.items)) {
        setError(result.error ?? "This access link is unavailable.");
      } else {
        setPayload(result);
      }
    } catch {
      setError("The entrusted archive could not be opened. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (!payload) {
    return (
      <section className="mt-8 max-w-2xl border border-line bg-white p-6 md:p-8">
        <h2 className="text-2xl text-navy">A private archive has been entrusted to you</h2>
        <p className="mt-3 leading-relaxed text-slate">The owner selected specific original records for you. Opening this release will redeem the one-time invitation. Email security scanners and link previews cannot redeem it by simply visiting this page.</p>
        <button type="button" onClick={openRelease} disabled={pending} className="mt-6 min-h-12 bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending ? "Opening entrusted records…" : "Open my entrusted records"}</button>
        {error ? <p role="alert" className="mt-4 text-sm text-red-800">{error}</p> : null}
      </section>
    );
  }

  return (
    <section className="mt-8 max-w-4xl border border-line bg-white p-5 md:p-8">
      <h2 className="text-2xl text-navy">{payload.record_display_name ? "Records from " + payload.record_display_name : "Entrusted records"}</h2>
      <p className="mt-2 text-sm text-slate">Hello {payload.recipient_name ?? "there"}. The following original material was selected for you.</p>
      <div className="mt-5 divide-y divide-line">
        {(payload.items ?? []).map((item, index) => <article key={index} className="py-4 first:pt-0">
          <h3 className="font-medium text-navy">{item.title || "Original archive item"}</h3>
          {item.description ? <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate">{item.description}</p> : null}
          {item.occurred_on ? <p className="mt-1 text-xs text-slate">Recorded date: {item.occurred_on}</p> : null}
          {item.url ? <a href={item.url} className="mt-3 inline-flex min-h-10 items-center border border-navy px-4 text-sm text-navy" target="_blank" rel="noreferrer">Open original {item.mime_type?.startsWith("image/") ? "image" : item.mime_type?.startsWith("audio/") ? "audio" : item.mime_type?.startsWith("video/") ? "video" : "file"}</a> : null}
        </article>)}
      </div>
      <p className="mt-6 text-sm leading-relaxed text-slate">{payload.notice ?? "This access was granted under a user-authored instruction. It does not transfer ownership or legal estate authority."}</p>
      <p className="mt-2 text-xs text-slate">Private access. Original file links expire after ten minutes. This invitation can be redeemed once.</p>
    </section>
  );
}
