import { NextResponse } from "next/server";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "Content-Type": "application/json; charset=utf-8",
};

export async function GET() {
  const user = await currentUser();
  const supabase = user ? await createSupabaseServerClient() : null;
  if (!user || !supabase) {
    return NextResponse.json({ error: "Sign in to export your private archive data." }, { status: 401, headers: privateHeaders });
  }

  const recordRow = (await supabase.from("human_records").select("id, record_code, display_name, birth_date, birth_date_precision, birth_place_label, life_status, evidence_class, created_at, updated_at").eq("owner_user_id", user.id).maybeSingle()).data;
  const recordId = recordRow?.id ?? null;
  const record = recordRow ? {
    record_code: recordRow.record_code,
    display_name: recordRow.display_name,
    birth_date: recordRow.birth_date,
    birth_date_precision: recordRow.birth_date_precision,
    birth_place_label: recordRow.birth_place_label,
    life_status: recordRow.life_status,
    evidence_class: recordRow.evidence_class,
    created_at: recordRow.created_at,
    updated_at: recordRow.updated_at,
  } : null;
  const [events, evidence, consents, accountConsents, corrections, contributions, rights, legacyRecipients, legacyRules, legacyItems, legacyDeliveries] = await Promise.all([
    recordId ? supabase.from("life_events").select("event_type, title, description, occurred_on, date_precision, place_label, visibility, evidence_class, created_at").eq("record_id", recordId).order("created_at", { ascending: true }) : Promise.resolve({ data: [] }),
    recordId ? supabase.from("evidence_items").select("source_type, source_description, evidence_reference, created_at").eq("record_id", recordId).order("created_at", { ascending: true }) : Promise.resolve({ data: [] }),
    recordId ? supabase.from("consent_grants").select("purpose, decision, policy_version, explanation_version, decided_at").eq("record_id", recordId).order("decided_at", { ascending: true }) : Promise.resolve({ data: [] }),
    supabase.from("user_consents").select("consent_type, status, policy_version, created_at").eq("user_id", user.id).order("created_at", { ascending: true }),
    recordId ? supabase.from("correction_requests").select("subject_type, reason, status, created_at, resolved_at").eq("record_id", recordId).order("created_at", { ascending: true }) : Promise.resolve({ data: [] }),
    supabase.from("own_perspective_contributions").select("contribution_type, title, topic, visibility, moderation_status, created_at, updated_at").order("created_at", { ascending: true }),
    supabase.from("archive_rights_requests").select("request_type, status, note, created_at, resolved_at").eq("user_id", user.id).order("created_at", { ascending: true }),
    recordId ? supabase.from("legacy_recipients").select("full_name, email, relationship_label, status, created_at, revoked_at").eq("record_id", recordId).order("created_at", { ascending: true }) : Promise.resolve({ data: [], error: null }),
    recordId ? supabase.from("legacy_release_rules").select("title, trigger_type, release_at, status, created_at, revoked_at").eq("record_id", recordId).order("created_at", { ascending: true }) : Promise.resolve({ data: [], error: null }),
    recordId ? supabase.from("legacy_release_items").select("item_type, item_id, created_at").eq("record_id", recordId).order("created_at", { ascending: true }) : Promise.resolve({ data: [], error: null }),
    recordId ? supabase.from("legacy_release_deliveries").select("status, queued_at, sent_at, accessed_at, last_error").eq("record_id", recordId).order("queued_at", { ascending: true }) : Promise.resolve({ data: [], error: null }),
  ]);
  const contributionRows = contributions.error
    ? (await supabase.from("perspective_contributions").select("contribution_type, title, topic, visibility, moderation_status, created_at, updated_at").eq("owner_user_id", user.id).order("created_at", { ascending: true })).data ?? []
    : contributions.data ?? [];

  const payload = {
    exported_at: new Date().toISOString(),
    account: { email: user.email ?? null },
    record: record ?? null,
    timeline_events: events.data ?? [],
    evidence_notes: evidence.data ?? [],
    record_consent_history: consents.data ?? [],
    account_consent_history: accountConsents.data ?? [],
    correction_requests: corrections.data ?? [],
    contributions: contributionRows,
    rights_requests: rights.error ? [] : rights.data ?? [],
    legacy_recipients: legacyRecipients.error ? [] : legacyRecipients.data ?? [],
    legacy_release_instructions: legacyRules.error ? [] : legacyRules.data ?? [],
    legacy_selected_items: legacyItems.error ? [] : legacyItems.data ?? [],
    legacy_delivery_history: legacyDeliveries.error ? [] : legacyDeliveries.data ?? [],
    limits: "This export contains only data this signed-in account can read. It is not a public record.",
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      ...privateHeaders,
      "Content-Disposition": 'attachment; filename="zakyron-archive-export.json"',
    },
  });
}
