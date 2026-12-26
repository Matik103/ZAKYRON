"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  CONSENT_PURPOSES,
  EVENT_TYPES,
  EXPLANATION_VERSION,
  InputError,
  POLICY_VERSION,
  consentDecisionFor,
  normalizeDate,
  optionalLabel,
  requiredLabel,
} from "@/lib/archive/input";
import { storedGeocodingProvider } from "@/lib/archive/geocoding";
import { atlasDeathReportingEnabled, atlasGeographyEnabled } from "@/lib/atlas/flags";
import { staffMayReviewAtlas } from "@/lib/admin/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { attachArchiveMediaToParent, discardUnattachedArchiveMedia, releaseArchiveMediaForParent } from "@/lib/archive/media-actions";

async function client() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/account/sign-in?error=unavailable");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/account/sign-in");
  return { supabase, user: data.user };
}

function withMediaNotice(message: string, attached: boolean): string {
  return attached ? `${message} Media attached privately.` : message;
}

async function failedSubmission(formData: FormData, message: string): Promise<string> {
  await discardUnattachedArchiveMedia(formData.get("mediaAttachments"));
  return message;
}

function failure(error: { code?: string } | null): string {
  if (!error) return "";
  if (error.code === "23505") return "You already have a record. It is shown below.";
  if (error.code === "23514" || error.code === "23502") return "That entry does not meet the archive rules.";
  return "The archive could not save that change.";
}

export async function saveRecord(_state: string, formData: FormData): Promise<string> {
  const { supabase, user } = await client();
  let mediaAttached = false;
  try {
    const displayName = optionalLabel(String(formData.get("displayName") ?? ""), 120);
    const place = optionalLabel(String(formData.get("place") ?? formData.get("birthPlace") ?? ""), 240);
    const birth = normalizeDate(String(formData.get("birthPrecision") ?? "unknown"), String(formData.get("birthDate") ?? ""));
    const existing = await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle();
    if (existing.error) return failedSubmission(formData, failure(existing.error));
    if (existing.data) {
      return failedSubmission(formData, "This record is locked. Request a correction or contact ZAKYRON to change it.");
    }
    const payload = {
      display_name: displayName,
      birth_date: birth.iso,
      birth_date_precision: birth.precision,
      birth_place_label: place,
    };
    const result = await supabase.from("human_records").insert({ ...payload, owner_user_id: user.id }).select("id").single();
    if (result.error || !result.data) return failedSubmission(formData, failure(result.error));
    const birthEvent = await savePrivateBirthEvent(supabase, user.id, result.data.id, birth, place, formData);
    const media = await attachArchiveMediaToParent("human_record", result.data.id, formData.get("mediaAttachments"));
    if (media.error) return `Your provisional record is saved. ${media.error}`;
    mediaAttached = media.attached > 0;
    if (birthEvent) {
      revalidatePath("/archive");
      revalidatePath("/archive/record");
      revalidatePath("/archive/timeline");
      return withMediaNotice(`Your provisional record is saved and locked. ${birthEvent}`, mediaAttached);
    }
  } catch (error) {
    return failedSubmission(formData, error instanceof InputError ? error.message : "The archive could not save that change.");
  }
  revalidatePath("/archive");
  revalidatePath("/archive/record");
  revalidatePath("/archive/timeline");
  revalidatePath("/archive/consent");
  revalidatePath("/archive/library");
  return withMediaNotice("Your provisional record is saved and locked. It is self-reported and not verified.", mediaAttached);
}

async function savePrivateBirthEvent(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  userId: string,
  recordId: string,
  birth: { precision: string; iso: string | null },
  place: string | null,
  formData?: FormData,
): Promise<string> {
  const existing = await supabase.from("life_events").select("id").eq("record_id", recordId).eq("event_type", "birth").eq("created_by", userId).limit(1);
  if (existing.data?.[0]) return "";
  const row: Record<string, unknown> = {
    record_id: recordId,
    created_by: userId,
    event_type: "birth",
    title: "Birth",
    occurred_on: birth.iso,
    date_precision: birth.precision,
    place_label: place,
    visibility: "private",
    evidence_class: "self_confirmed",
  };
  if (atlasGeographyEnabled()) {
    const rawLat = String(formData?.get("latitude") ?? "").trim();
    const rawLon = String(formData?.get("longitude") ?? "").trim();
    const latitude = rawLat ? Number(rawLat) : null;
    const longitude = rawLon ? Number(rawLon) : null;
    if ((latitude === null) !== (longitude === null)) return "The birthplace coordinates were incomplete, so the private birth event was not linked to the map.";
    if (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) return "The birthplace latitude was invalid, so the private birth event was not linked to the map.";
    if (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) return "The birthplace longitude was invalid, so the private birth event was not linked to the map.";
    const precision = String(formData?.get("locationPrecision") ?? (place ? "city" : "unknown"));
    if (!["exact", "city", "region", "country", "unknown"].includes(precision)) return "The birthplace precision was invalid, so the private birth event was not linked to the map.";
    if (precision === "exact" && latitude === null) return "Select a birthplace suggestion before choosing exact precision.";
    if (precision === "unknown" && latitude !== null) return "Choose a known precision for the selected birthplace.";
    row.location_kind = "birthplace";
    row.location_precision = latitude === null && precision === "exact" ? "city" : precision;
    row.location_label = place;
    row.location_latitude = latitude;
    row.location_longitude = longitude;
    try {
      row.geocoding_provider = storedGeocodingProvider(latitude, place, String(formData?.get("geocodingProvider") ?? ""));
    } catch {
      return "Select a birthplace suggestion before saving its private map point.";
    }
    row.verification_status = "unreviewed";
  }
  const inserted = await supabase.from("life_events").insert(row).select("id").single();
  if (inserted.error || !inserted.data) return "The private birth event could not be added to the timeline.";
  return "";
}

export async function ensurePrivateBirthFromRecord(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  const record = await supabase.from("human_records").select("id, birth_date, birth_date_precision, birth_place_label").eq("owner_user_id", data.user.id).maybeSingle();
  if (!record.data) return;
  await savePrivateBirthEvent(
    supabase,
    data.user.id,
    record.data.id,
    { precision: record.data.birth_date_precision, iso: record.data.birth_date },
    record.data.birth_place_label,
  );
}

async function latestConsent(recordId: string, purpose: string): Promise<string | null> {
  const { supabase } = await client();
  const history = await supabase.from("consent_grants").select("purpose, decision, decided_at").eq("record_id", recordId).eq("purpose", purpose).order("decided_at", { ascending: false }).order("id", { ascending: false }).limit(1);
  return history.data?.[0]?.decision ?? null;
}

export async function attachRecordMedia(_state: string, formData: FormData): Promise<string> {
  const { supabase, user } = await client();
  const record = await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle();
  if (record.error || !record.data) return failedSubmission(formData, "Create your provisional record before adding private media.");
  if ((await latestConsent(record.data.id, "media")) !== "granted") {
    return failedSubmission(formData, "Grant photographs and recordings consent before adding private media.");
  }
  const media = await attachArchiveMediaToParent("human_record", record.data.id, formData.get("mediaAttachments"));
  if (media.error) return media.error;
  if (!media.attached) return failedSubmission(formData, "Choose a file before saving it to the personal archive.");
  revalidatePath("/archive/record");
  revalidatePath("/archive/library");
  return "The file is saved privately with your record.";
}

export async function saveFamilyRelationship(_state: string, formData: FormData): Promise<string> {
  const { supabase, user } = await client();
  try {
    const record = await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle();
    if (record.error || !record.data) return "Create your provisional record before recording a family connection.";
    const relationship = requiredLabel(String(formData.get("relationship") ?? ""), 80);
    const person = requiredLabel(String(formData.get("person") ?? ""), 120);
    const result = await supabase.from("record_relationships").insert({
      record_id: record.data.id,
      related_record_id: null,
      relationship_label: relationship,
      related_person_label: person,
      created_by: user.id,
    });
    if (result.error) return failure(result.error);
  } catch (error) {
    return error instanceof InputError ? error.message : "The archive could not save that change.";
  }
  revalidatePath("/archive/family");
  return "The private family connection is saved. It does not open another person's archive.";
}

export async function deleteFamilyRelationship(formData: FormData) {
  const { supabase, user } = await client();
  const relationshipId = String(formData.get("relationshipId") ?? "");
  const record = await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle();
  if (!record.data || !/^[0-9a-f-]{36}$/i.test(relationshipId)) redirect("/archive/family");
  await supabase.from("record_relationships").delete().eq("id", relationshipId).eq("record_id", record.data.id).eq("created_by", user.id);
  revalidatePath("/archive/family");
  redirect("/archive/family");
}

export async function saveLegacyConsent(_state: string, formData: FormData): Promise<string> {
  const { supabase, user } = await client();
  const record = await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle();
  if (record.error || !record.data) return "Create your provisional record before recording a legacy decision.";
  const recordId = record.data.id;
  const purposes = ["legacy_preserve", "legacy_remember"] as const;
  const history = await supabase.from("consent_grants").select("purpose, decision, decided_at").eq("record_id", recordId).in("purpose", [...purposes, "legacy_interact"]).order("decided_at", { ascending: false }).order("id", { ascending: false });
  if (history.error) return failure(history.error);
  const latest = new Map<string, string>();
  for (const row of history.data ?? []) {
    if (!latest.has(row.purpose)) latest.set(row.purpose, row.decision);
  }
  try {
    const inserts: Array<{
      record_id: string;
      purpose: "legacy_preserve" | "legacy_remember" | "legacy_interact";
      decision: "granted" | "withdrawn";
      policy_version: string;
      explanation_version: string;
      granted_by: string;
      withdrawn_at: string | null;
      context: { source: string };
    }> = purposes.flatMap((purpose) => {
      const decision = consentDecisionFor(purpose, formData.get(purpose) === "on");
      if (latest.get(purpose) === decision) return [];
      return [{
        record_id: recordId,
        purpose,
        decision,
        policy_version: POLICY_VERSION,
        explanation_version: EXPLANATION_VERSION,
        granted_by: user.id,
        withdrawn_at: decision === "withdrawn" ? new Date().toISOString() : null,
        context: { source: "legacy-page" },
      }];
    });
    if (latest.get("legacy_interact") !== "withdrawn") {
      inserts.push({
        record_id: recordId,
        purpose: "legacy_interact",
        decision: "withdrawn",
        policy_version: POLICY_VERSION,
        explanation_version: EXPLANATION_VERSION,
        granted_by: user.id,
        withdrawn_at: new Date().toISOString(),
        context: { source: "legacy-page" },
      });
    }
    if (inserts.length === 0) return "Those legacy choices are already recorded.";
    const result = await supabase.from("consent_grants").insert(inserts);
    if (result.error) return failure(result.error);
  } catch (error) {
    return error instanceof InputError ? error.message : "The archive could not save that change.";
  }
  revalidatePath("/archive/legacy");
  revalidatePath("/archive/family");
  revalidatePath("/archive/consent");
  return "Your legacy decision was added to the consent history. Earlier decisions remain.";
}

export async function saveEvent(_state: string, formData: FormData): Promise<string> {
  const { supabase, user } = await client();
  let mediaAttached = false;
  try {
    const record = await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle();
    if (record.error || !record.data) return failedSubmission(formData, "Create your provisional record before adding a timeline event.");
    const eventType = String(formData.get("eventType") ?? "");
    if (!EVENT_TYPES.includes(eventType as (typeof EVENT_TYPES)[number])) throw new InputError("Choose an event type.");
    const date = normalizeDate(String(formData.get("datePrecision") ?? "unknown"), String(formData.get("occurredOn") ?? ""));
    const place = optionalLabel(String(formData.get("place") ?? ""), 240);
    const row: Record<string, unknown> = {
      event_type: eventType,
      title: requiredLabel(String(formData.get("title") ?? ""), 160),
      description: optionalLabel(String(formData.get("description") ?? ""), 4000),
      occurred_on: date.iso,
      date_precision: date.precision,
      place_label: place,
    };
    const geographyEnabled = atlasGeographyEnabled();
    if (eventType === "death_report" && !atlasDeathReportingEnabled()) {
      return failedSubmission(formData, "Death reporting is not yet enabled for this archive. Your existing records remain unchanged.");
    }
    if (geographyEnabled) {
      const rawLat = String(formData.get("latitude") ?? "").trim();
      const rawLon = String(formData.get("longitude") ?? "").trim();
      const latitude = rawLat ? Number(rawLat) : null;
      const longitude = rawLon ? Number(rawLon) : null;
      if ((latitude === null) !== (longitude === null)) throw new InputError("Choose a location result or leave its coordinates empty.");
      if (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) throw new InputError("The selected latitude is invalid.");
      if (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) throw new InputError("The selected longitude is invalid.");
      const kind = String(formData.get("locationKind") ?? "event_place");
      const precision = String(formData.get("locationPrecision") ?? "unknown");
      if (!["birthplace", "deathplace", "residence", "event_place"].includes(kind)) throw new InputError("Choose a valid location type.");
      if (!["exact", "city", "region", "country", "unknown"].includes(precision)) throw new InputError("Choose a valid location precision.");
      if (precision === "exact" && latitude === null) throw new InputError("Select an exact geographic point before choosing exact precision.");
      if (precision === "unknown" && latitude !== null) throw new InputError("Choose a known precision for a selected geographic point.");
      row.location_kind = kind;
      row.location_precision = precision;
      row.location_label = place;
      row.location_latitude = latitude;
      row.location_longitude = longitude;
      try {
        row.geocoding_provider = storedGeocodingProvider(latitude, place, String(formData.get("geocodingProvider") ?? ""));
      } catch {
        throw new InputError("Choose a place from the suggestions before saving its coordinates.");
      }
    }
    const eventId = String(formData.get("eventId") ?? "");
    const result = eventId
      ? await supabase.from("life_events").update(row).eq("id", eventId).eq("record_id", record.data.id).eq("created_by", user.id).select("id").single()
      : await supabase.from("life_events").insert({
          ...row,
          ...(geographyEnabled ? { verification_status: eventType === "death_report" ? "reported" : "unreviewed" } : {}),
          record_id: record.data.id,
          created_by: user.id,
          visibility: "private",
          evidence_class: "self_confirmed",
        }).select("id").single();
    if (result.error || !result.data) return failedSubmission(formData, failure(result.error));
    const media = await attachArchiveMediaToParent("life_event", result.data.id, formData.get("mediaAttachments"));
    if (media.error) return `The event was saved. ${media.error}`;
    mediaAttached = media.attached > 0;
  } catch (error) {
    return failedSubmission(formData, error instanceof InputError ? error.message : "The archive could not save that change.");
  }
  revalidatePath("/archive/timeline");
  return withMediaNotice("The private event is saved. It is self-confirmed, not verified.", mediaAttached);
}

export async function submitEventEvidence(_state: string, formData: FormData): Promise<string> {
  const { supabase, user } = await client();
  let mediaAttached = false;
  try {
    const record = await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle();
    if (record.error || !record.data) return failedSubmission(formData, "Create your provisional record before submitting evidence.");
    const eventId = requiredLabel(String(formData.get("eventId") ?? ""), 64);
    const event = await supabase.from("life_events").select("id").eq("id", eventId).eq("record_id", record.data.id).maybeSingle();
    if (event.error || !event.data) return failedSubmission(formData, "That private event could not be found.");
    const sourceType = String(formData.get("sourceType") ?? "");
    if (!["document", "institutional_record", "family_witness", "historical_source", "other"].includes(sourceType)) {
      throw new InputError("Choose an evidence source type.");
    }
    const description = requiredLabel(String(formData.get("sourceDescription") ?? ""), 2000);
    if (description.length < 20) throw new InputError("Describe the source in at least 20 characters.");
    const reference = optionalLabel(String(formData.get("sourceReference") ?? ""), 500);
    const result = await supabase.from("evidence_items").insert({
      record_id: record.data.id,
      life_event_id: eventId,
      source_type: sourceType,
      source_description: description,
      evidence_reference: reference,
      submitted_by: user.id,
    }).select("id").single();
    if (result.error || !result.data) return failedSubmission(formData, failure(result.error));
    const media = await attachArchiveMediaToParent("evidence_item", result.data.id, formData.get("mediaAttachments"));
    if (media.error) return `The evidence source was submitted. ${media.error}`;
    mediaAttached = media.attached > 0;
  } catch (error) {
    return failedSubmission(formData, error instanceof InputError ? error.message : "The evidence source could not be saved.");
  }
  revalidatePath("/archive/timeline");
  revalidatePath("/archive/review");
  return withMediaNotice("The evidence source was submitted for review. It is not verified.", mediaAttached);
}

export async function deleteEvent(formData: FormData) {
  const { supabase, user } = await client();
  const eventId = String(formData.get("eventId") ?? "");
  const confirmed = formData.get("confirm") === "yes";
  if (!eventId || !confirmed) redirect("/archive/timeline?error=confirm");
  const record = await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle();
  if (!record.data) redirect("/archive/timeline");
  await releaseArchiveMediaForParent("life_event", eventId);
  await supabase.from("life_events").delete().eq("id", eventId).eq("record_id", record.data.id).eq("created_by", user.id);
  revalidatePath("/archive/timeline");
  redirect("/archive/timeline?notice=removed");
}

export async function saveConsent(_state: string, formData: FormData): Promise<string> {
  const { supabase, user } = await client();
  const record = await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle();
  if (record.error || !record.data) return "Create your provisional record before recording a consent decision.";
  const recordId = record.data.id;
  const history = await supabase.from("consent_grants").select("purpose, decision, decided_at").eq("record_id", recordId).order("decided_at", { ascending: false }).order("id", { ascending: false });
  if (history.error) return failure(history.error);
  const latest = new Map<string, string>();
  for (const row of history.data ?? []) {
    if (!latest.has(row.purpose)) latest.set(row.purpose, row.decision);
  }
  try {
    const inserts = CONSENT_PURPOSES.flatMap((item) => {
      const enabled = formData.get(item.purpose) === "on";
      const decision = consentDecisionFor(item.purpose, enabled);
      if (latest.get(item.purpose) === decision) return [];
      return [{
        record_id: recordId,
        purpose: item.purpose,
        decision,
        policy_version: POLICY_VERSION,
        explanation_version: EXPLANATION_VERSION,
        granted_by: user.id,
        withdrawn_at: decision === "withdrawn" ? new Date().toISOString() : null,
        context: {},
      }];
    });
    if (inserts.length === 0) return "Those choices are already recorded.";
    const result = await supabase.from("consent_grants").insert(inserts);
    if (result.error) return failure(result.error);
  } catch (error) {
    return error instanceof InputError ? error.message : "The archive could not save that change.";
  }
  revalidatePath("/archive/consent");
  return "Your decision was added to the consent history. Earlier decisions remain.";
}

export async function submitDeathReport(_state: string, formData: FormData): Promise<string> {
  const { supabase } = await client();
  if (!atlasDeathReportingEnabled()) return failedSubmission(formData, "Death reporting is not enabled yet.");
  try {
    const recordCode = requiredLabel(String(formData.get("recordCode") ?? ""), 36);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(recordCode)) {
      throw new InputError("Enter the person's ZAKYRON record code.");
    }
    const relationship = requiredLabel(String(formData.get("relationship") ?? ""), 120);
    const date = normalizeDate(String(formData.get("datePrecision") ?? "unknown"), String(formData.get("occurredOn") ?? ""));
    const place = optionalLabel(String(formData.get("place") ?? ""), 240);
    const precision = String(formData.get("locationPrecision") ?? "unknown");
    if (!["exact", "city", "region", "country", "unknown"].includes(precision)) throw new InputError("Choose a valid location precision.");
    const rawLat = String(formData.get("latitude") ?? "").trim();
    const rawLon = String(formData.get("longitude") ?? "").trim();
    const latitude = rawLat ? Number(rawLat) : null;
    const longitude = rawLon ? Number(rawLon) : null;
    if ((latitude === null) !== (longitude === null)) throw new InputError("Choose a location result or leave coordinates empty.");
    if (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) throw new InputError("The selected latitude is invalid.");
    if (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) throw new InputError("The selected longitude is invalid.");
    if (precision === "exact" && latitude === null) throw new InputError("Select an exact geographic point before choosing exact precision.");
    if (precision === "unknown" && latitude !== null) throw new InputError("Choose a known precision for a selected geographic point.");
    const sourceType = String(formData.get("sourceType") ?? "");
    if (!["document", "institutional_record", "family_witness", "historical_source", "other"].includes(sourceType)) {
      throw new InputError("Choose an evidence source type.");
    }
    const sourceDescription = requiredLabel(String(formData.get("sourceDescription") ?? ""), 2000);
    if (sourceDescription.length < 20) throw new InputError("Describe the source in at least 20 characters.");
    const reference = optionalLabel(String(formData.get("sourceReference") ?? ""), 500);
    let geocodingProvider: string | null;
    try {
      geocodingProvider = storedGeocodingProvider(latitude, place, String(formData.get("geocodingProvider") ?? ""));
    } catch {
      throw new InputError("Choose a place from the suggestions before saving its coordinates.");
    }
    const result = await supabase.rpc("submit_death_report_with_media", {
      p_record_code: recordCode,
      p_relationship_label: relationship,
      p_occurred_on: date.iso,
      p_date_precision: date.precision,
      p_place_label: place,
      p_location_precision: precision,
      p_location_latitude: latitude,
      p_location_longitude: longitude,
      p_geocoding_provider: geocodingProvider,
      p_source_type: sourceType,
      p_source_description: sourceDescription,
      p_evidence_reference: reference,
    });
    if (result.error) {
      const dailyLimit = String(result.error.message ?? "").includes("daily report limit");
      return failedSubmission(
        formData,
        dailyLimit
          ? "The daily report limit has been reached. Please try again later."
          : "The report could not be submitted. Check the information and try again.",
      );
    }
    if (result.data) {
      await attachArchiveMediaToParent("death_report", result.data, formData.get("mediaAttachments"));
    } else {
      await discardUnattachedArchiveMedia(formData.get("mediaAttachments"));
    }
  } catch (error) {
    return failedSubmission(formData, error instanceof InputError ? error.message : "The report could not be submitted.");
  }
  revalidatePath("/archive/death-report");
  revalidatePath("/archive/review");
  return "If a matching eligible record exists, the report has been received for review. A submission is not a verified death.";
}

export async function reviewDeathReport(_state: string, formData: FormData): Promise<string> {
  const { supabase } = await client();
  if (!(await staffMayReviewAtlas())) return "Atlas reviewer permission is required.";
  const reportId = String(formData.get("reportId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  try {
    if (!reportId || !/^[0-9a-f-]{36}$/i.test(reportId)) throw new InputError("Choose a valid report.");
    if (!["under_review", "verified", "rejected"].includes(decision)) throw new InputError("Choose a review decision.");
    const note = requiredLabel(String(formData.get("reviewNote") ?? ""), 2000);
    if (note.length < 20) throw new InputError("A review note of at least 20 characters is required.");
    const result = await supabase.rpc("review_death_report", {
      p_report_id: reportId,
      p_decision: decision,
      p_review_note: note,
    });
    if (result.error) return "The death-report decision could not be recorded. Check the report and review status.";
  } catch (error) {
    return error instanceof InputError ? error.message : "The death-report decision could not be recorded.";
  }
  revalidatePath("/archive/review");
  revalidatePath("/admin/atlas");
  revalidatePath("/atlas");
  return "The death-report review decision was recorded.";
}

export async function reviewLifeEvent(_state: string, formData: FormData): Promise<string> {
  const { supabase } = await client();
  if (!(await staffMayReviewAtlas())) return "Atlas reviewer permission is required.";
  const eventId = String(formData.get("eventId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  try {
    if (!eventId || !/^[0-9a-f-]{36}$/i.test(eventId)) throw new InputError("Choose a valid event.");
    if (!["under_review", "verified", "rejected"].includes(decision)) throw new InputError("Choose a review decision.");
    const note = requiredLabel(String(formData.get("reviewNote") ?? ""), 2000);
    if (note.length < 20) throw new InputError("A review note of at least 20 characters is required.");
    const result = await supabase.rpc("review_life_event", {
      p_event_id: eventId,
      p_decision: decision,
      p_review_note: note,
    });
    if (result.error) return "The review decision could not be recorded. Check the event's evidence and review status.";
  } catch (error) {
    return error instanceof InputError ? error.message : "The review decision could not be recorded.";
  }
  revalidatePath("/archive/review");
  revalidatePath("/admin/atlas");
  revalidatePath("/atlas");
  return "The review decision was recorded. Approved events may appear in the public Atlas only when the privacy threshold is met.";
}

export async function requestCorrection(_state: string, formData: FormData): Promise<string> {
  const { supabase, user } = await client();
  let mediaAttached = false;
  try {
    const record = await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle();
    if (record.error || !record.data) return failedSubmission(formData, "Create your provisional record before requesting a correction.");
    const reason = requiredLabel(String(formData.get("reason") ?? ""), 2000);
    if (reason.length < 20) throw new InputError("Describe the correction in at least a short sentence.");
    const result = await supabase.from("correction_requests").insert({
      record_id: record.data.id,
      requested_by: user.id,
      subject_type: "human_record",
      subject_id: record.data.id,
      reason,
      proposed_correction: { source: "self-reported" },
      status: "submitted",
      resolved_at: null,
    }).select("id").single();
    if (result.error || !result.data) return failedSubmission(formData, failure(result.error));
    const media = await attachArchiveMediaToParent("correction_request", result.data.id, formData.get("mediaAttachments"));
    if (media.error) return `Your correction request was submitted. ${media.error}`;
    mediaAttached = media.attached > 0;
  } catch (error) {
    return failedSubmission(formData, error instanceof InputError ? error.message : "The archive could not save that change.");
  }
  revalidatePath("/archive/record");
  return withMediaNotice("Your correction request is submitted. It is not applied or verified by this form.", mediaAttached);
}
