import type { Metadata } from "next";
import { publicSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Entrusted archive records · ZAKYRON",
  robots: { index: false, follow: false, noarchive: true },
};

type ReleasePayload = {
  recipient_name?: string;
  record_display_name?: string | null;
  released_at?: string;
  notice?: string;
  items?: Array<{ item_type: string; title: string; description?: string | null; occurred_on?: string | null; mime_type?: string | null; url?: string | null }>;
  error?: string;
};

export default async function LegacyAccessPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  if (!/^[0-9a-f]{64}$/.test(token)) return <main className="mx-auto max-w-3xl px-6 py-20"><h1 className="text-3xl text-navy">This access link is unavailable</h1><p className="mt-4 text-slate">The link may be incomplete, expired, or already used.</p></main>;
  const config = await publicSupabaseConfig();
  if (!config) return <main className="mx-auto max-w-3xl px-6 py-20"><h1 className="text-3xl text-navy">Archive access is temporarily unavailable</h1></main>;
  let payload: ReleasePayload | null = null;
  try {
    const response = await fetch(config.url + "/functions/v1/legacy-continuity?token=" + token, {
      headers: { apikey: config.anonKey }, cache: "no-store",
    });
    if (response.ok) payload = await response.json();
  } catch {
    payload = null;
  }
  if (!payload || !Array.isArray(payload.items)) return <main className="mx-auto max-w-3xl px-6 py-20"><p className="text-xs uppercase tracking-[0.14em] text-gold-deep">ZAKYRON · Legacy & Continuity</p><h1 className="mt-3 text-3xl text-navy">This access link is unavailable</h1><p className="mt-4 leading-relaxed text-slate">It may have expired, already been used, or been revoked by the archive owner. If you believe this is an error, contact ZAKYRON using the original notification.</p></main>;

  return (
    <main className="mx-auto max-w-4xl px-6 py-14">
      <p className="text-xs uppercase tracking-[0.14em] text-gold-deep">ZAKYRON · Legacy & Continuity</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">A story entrusted to you.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-slate">Hello {payload.recipient_name ?? "there"}. The archive owner selected the following original material for you to access.</p>
      <section className="mt-8 border border-line bg-white p-5 md:p-7">
        <h2 className="text-xl text-navy">{payload.record_display_name ? "Records from " + payload.record_display_name : "Entrusted records"}</h2>
        <div className="mt-5 divide-y divide-line">
          {payload.items.map((item, index) => <article key={index} className="py-4 first:pt-0">
            <h3 className="font-medium text-navy">{item.title || "Original archive item"}</h3>
            {item.description ? <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate">{item.description}</p> : null}
            {item.occurred_on ? <p className="mt-1 text-xs text-slate">Recorded date: {item.occurred_on}</p> : null}
            {item.url ? <a href={item.url} className="mt-3 inline-flex min-h-10 items-center border border-navy px-4 text-sm text-navy" target="_blank" rel="noreferrer">Open original {item.mime_type?.startsWith("image/") ? "image" : item.mime_type?.startsWith("audio/") ? "audio" : item.mime_type?.startsWith("video/") ? "video" : "file"}</a> : null}
          </article>)}
        </div>
      </section>
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-slate">{payload.notice ?? "This access was granted under a user-authored instruction. It does not transfer ownership or legal estate authority."}</p>
      <p className="mt-2 text-xs text-slate">Private access. Links to original files expire after ten minutes. This invitation can be redeemed once.</p>
    </main>
  );
}
