import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LegacyContinuityWorkspace } from "@/components/legacy-continuity-workspace";
import { minimumLegacyReleaseDate } from "@/lib/archive/legacy-release-date";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Legacy & Continuity",
  description: "Designate trusted recipients, choose specific original records, and define the conditions under which your instructions may be carried out.",
};

export default function LegacyPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Legacy & Continuity</p>
      <h1 className="mt-3 max-w-4xl text-4xl leading-tight text-navy md:text-5xl">Your story remains yours. You decide what may continue.</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate">Choose who may receive selected original records, which records they may open, and the conditions that should apply. A designation is not immediate access, a transfer of ownership, or a legal will.</p>
      <Suspense fallback={<p className="mt-8 text-sm">Loading your continuity plan…</p>}>
        <LegacySession />
      </Suspense>
      <div className="mt-10 max-w-4xl space-y-4 leading-relaxed text-slate">
        <p>Legacy & Continuity connects personal preservation with carefully limited access across time. You can name trusted people, set a future release date or require independently verified death, and select the precise original material covered by each instruction.</p>
        <p>Each instruction remains subject to your latest consent, the recipient remaining active, and the archive&apos;s verification and security safeguards. A death report, inactivity, or an unverified message never triggers access. Incapacity and emergency access require a separate, independently authorized process.</p>
        <p><a href="/archive/family" className="text-navy underline decoration-gold underline-offset-4">Family connections stay on your record</a> and do not become trusted recipients unless you designate them here.</p>
      </div>
    </main>
  );
}

async function LegacySession() {
  const user = await currentUser();
  const supabase = user ? await createSupabaseServerClient() : null;
  if (!user) redirect("/account/sign-in?next=%2Farchive%2Flegacy");
  if (!supabase) return <p className="mt-8 text-sm">Legacy & Continuity is temporarily unavailable.</p>;

  const record = (await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle()).data;
  const minReleaseDate = minimumLegacyReleaseDate();
  if (!record) return <LegacyContinuityWorkspace hasRecord={false} current={{}} recipients={[]} rules={[]} items={[]} minReleaseDate={minReleaseDate} />;

  const [consentHistory, recipientRows, ruleRows, mediaRows, eventRows] = await Promise.all([
    supabase.from("consent_grants").select("purpose, decision, decided_at").eq("record_id", record.id).in("purpose", ["legacy_preserve", "legacy_remember"]).order("decided_at", { ascending: false }).order("id", { ascending: false }),
    supabase.from("legacy_recipients").select("id, full_name, email, relationship_label, status").eq("record_id", record.id).eq("owner_user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("legacy_release_rules").select("id, title, recipient_id, trigger_type, release_at, status").eq("record_id", record.id).eq("owner_user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("archive_media_attachments").select("id, original_name, mime_type, parent_type, created_at").eq("owner_user_id", user.id).eq("scan_status", "content_checked").in("parent_type", ["human_record", "life_event"]).order("created_at", { ascending: false }),
    supabase.from("life_events").select("id, title, event_type, occurred_on, date_precision").eq("record_id", record.id).eq("visibility", "private").order("created_at", { ascending: false }),
  ]);

  const current: Record<string, string> = {};
  for (const row of consentHistory.data ?? []) if (!current[row.purpose]) current[row.purpose] = row.decision;
  const recipients = (recipientRows.data ?? []).map((row) => ({
    id: row.id, fullName: row.full_name, email: row.email,
    relationship: row.relationship_label, status: row.status,
  }));
  const recipientMap = new Map(recipients.map((row) => [row.id, row]));
  const ruleIds = (ruleRows.data ?? []).map((row) => row.id);
  const [deliveryRows, itemRows] = ruleIds.length ? await Promise.all([
    supabase.from("legacy_release_deliveries").select("rule_id, status, queued_at").in("rule_id", ruleIds).order("queued_at", { ascending: false }),
    supabase.from("legacy_release_items").select("rule_id, item_type, item_id").in("rule_id", ruleIds),
  ]) : [{ data: [] }, { data: [] }];
  const latestDelivery = new Map<string, string>();
  for (const row of deliveryRows.data ?? []) if (!latestDelivery.has(row.rule_id)) latestDelivery.set(row.rule_id, row.status);
  const itemCounts = new Map<string, number>();
  for (const row of itemRows.data ?? []) itemCounts.set(row.rule_id, (itemCounts.get(row.rule_id) ?? 0) + 1);
  const rules = (ruleRows.data ?? []).map((row) => {
    const recipient = recipientMap.get(row.recipient_id);
    return {
      id: row.id, title: row.title, triggerType: row.trigger_type, releaseAt: row.release_at,
      status: row.status, recipientName: recipient?.fullName ?? "Removed recipient",
      recipientEmail: recipient?.email ?? "", deliveryStatus: latestDelivery.get(row.id) ?? null,
      itemCount: itemCounts.get(row.id) ?? 0,
    };
  });
  const items = [
    ...(mediaRows.data ?? []).map((row) => ({
      id: row.id, value: "archive_media:" + row.id, title: row.original_name,
      detail: "Original file · " + row.mime_type + " · " + row.parent_type.replaceAll("_", " "),
      kind: "archive_media" as const,
    })),
    ...(eventRows.data ?? []).map((row) => ({
      id: row.id, value: "life_event:" + row.id, title: row.title,
      detail: "Private life event · " + row.event_type.replaceAll("_", " "),
      kind: "life_event" as const,
    })),
  ];
  return <LegacyContinuityWorkspace hasRecord current={current} recipients={recipients} rules={rules} items={items} minReleaseDate={minReleaseDate} />;
}
