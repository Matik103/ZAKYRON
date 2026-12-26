import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { TimelineWorkspace, type TimelineEvent } from "@/components/timeline-workspace";
import { ArchiveMediaList } from "@/components/archive-media-list";
import { ensurePrivateBirthFromRecord } from "@/lib/archive/actions";
import { dateInputValue, type DatePrecision } from "@/lib/archive/input";
import { atlasGeographyEnabled } from "@/lib/atlas/flags";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Life timeline",
  description: "A life timeline that preserves sequence, context, and uncertainty without inventing exact dates.",
};

export default function TimelinePage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Life timeline</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">A life is not a list of dates. Some of the dates are not even known.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Private events stay on this account. An unknown date is stored as unknown. A year or month is not turned into a claimed day.</p>
      <Suspense fallback={<p className="mt-8 text-sm">Loading your timeline…</p>}>
        <TimelineSession searchParams={searchParams} />
      </Suspense>
      <div className="mt-10 max-w-2xl space-y-4 leading-relaxed">
        <p>A timeline is a way to keep the sequence of a life without sanding off the parts that memory cannot date. A birth, a crossing, a marriage, a loss, a piece of work, a return: each can matter whether or not a calendar day survives.</p>
        <p>An event worth keeping has four qualities. What happened, in the person&apos;s own account rather than a template. When it happened, which may be a day, a season, a span of years, or unknown. How it is known: remembered, reported, or documented. And who may see it. The last of these begins as private. Sharing is a separate choice attached to that event, not to the whole life.</p>
        <p>The danger of a timeline is false precision. A system that demands a day will invent one. ZAKYRON&apos;s timeline is meant to refuse that demand, so that an uncertain memory is not laundered into a fact.</p>
      </div>
    </main>
  );
}

async function TimelineSession({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const params = await searchParams;
  const user = await currentUser();
  const supabase = user ? await createSupabaseServerClient() : null;
  const record = supabase && user
    ? (await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle()).data
    : null;
  if (record) await ensurePrivateBirthFromRecord();
  const geographyEnabled = atlasGeographyEnabled();
  const eventColumns = geographyEnabled
    ? "id, event_type, title, description, occurred_on, date_precision, place_label, location_latitude, location_longitude, location_kind, location_precision, geocoding_provider"
    : "id, event_type, title, description, occurred_on, date_precision, place_label";
  const eventResult = supabase && record
    ? await supabase.from("life_events").select(eventColumns).eq("record_id", record.id).order("occurred_on", { ascending: true, nullsFirst: false })
    : { data: [] };
  const events = (eventResult.data ?? []) as unknown as Array<{
    id: string; event_type: string; title: string; description: string | null;
    occurred_on: string | null; date_precision: string; place_label: string | null;
    location_latitude?: number | null; location_longitude?: number | null;
    location_kind?: string; location_precision?: string; geocoding_provider?: string | null;
  }>;
  const evidenceRows = supabase && events.length
    ? await supabase.from("evidence_items").select("id, life_event_id, source_type")
        .in("life_event_id", events.map((event) => event.id))
    : { data: [] };
  const mediaResult = supabase && events.length
    ? await supabase.from("archive_media_attachments")
        .select("id, parent_id, original_name, byte_size, storage_object_path, scan_status")
        .eq("parent_type", "life_event")
        .eq("scan_status", "content_checked")
        .in("parent_id", events.map((event) => event.id))
        .order("created_at", { ascending: true })
    : { data: [] };
  const mediaByEvent = new Map<string, Array<{ id: string; name: string; byteSize: number; url: string }>>();
  for (const item of mediaResult.data ?? []) {
    const { data: signed } = await supabase!.storage.from("human-archive-private")
      .createSignedUrl(item.storage_object_path, 15 * 60, { download: item.original_name });
    if (!signed?.signedUrl) continue;
    const current = mediaByEvent.get(item.parent_id) ?? [];
    current.push({ id: item.id, name: item.original_name, byteSize: item.byte_size, url: signed.signedUrl });
    mediaByEvent.set(item.parent_id, current);
  }
  const timeline: TimelineEvent[] = events.map((event) => ({
    id: event.id,
    media: mediaByEvent.get(event.id) ?? [],
    eventType: event.event_type,
    title: event.title,
    description: event.description ?? "",
    occurredOn: dateInputValue(event.date_precision as DatePrecision, event.occurred_on),
    datePrecision: event.date_precision as DatePrecision,
    place: event.place_label ?? "",
    latitude: event.location_latitude ?? null,
    longitude: event.location_longitude ?? null,
    locationKind: event.location_kind,
    locationPrecision: event.location_precision,
    geocodingProvider: event.geocoding_provider ?? "",
  }));
  const notice = params.notice === "removed" ? "The event was removed from your private timeline." : params.error === "confirm" ? "Confirm the removal before deleting an event." : undefined;
  if (!user) redirect("/account/sign-in?next=%2Farchive%2Ftimeline");
  if (!record) return <p className="mt-8 text-sm"><Link href="/archive/record" className="text-navy underline decoration-gold underline-offset-4">Create your provisional record</Link> before adding private events.</p>;
  return (
    <>
      <TimelineWorkspace events={timeline} notice={notice} allowDeathReports={false} enableCoordinates={geographyEnabled} />
      {evidenceRows.data?.map((item) => <ArchiveMediaList key={item.id} parentType="evidence_item" parentId={item.id} title={`Evidence attachments · ${item.source_type}`} />)}
    </>
  );
}
