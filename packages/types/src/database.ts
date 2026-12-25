// ZAKYRON database contract. Keep aligned with Supabase migrations.
// Do not log these records or place private fields in analytics.

export type EvidenceClass = "provisional" | "self_confirmed" | "institutionally_verified" | "historically_documented";
export type LifeStatus = "living" | "death_reported" | "death_verified" | "historical";
export type DatePrecision = "day" | "month" | "year" | "approximate" | "unknown";
export type ArchiveItemKind = "story" | "document" | "photograph" | "audio" | "video" | "other";
export type ConsentPurpose = "archive" | "family_access" | "health_data" | "research" | "media" | "legacy_preserve" | "legacy_remember" | "legacy_interact";
export type ConsentDecision = "granted" | "withdrawn";

export type ArchiveMediaParentType =
  | "human_record"
  | "life_event"
  | "evidence_item"
  | "death_report"
  | "perspective_contribution"
  | "correction_request";

export interface ArchiveMediaAttachment {
  id: string;
  owner_user_id: string;
  parent_type: ArchiveMediaParentType;
  parent_id: string;
  storage_object_path: string;
  original_name: string;
  mime_type: string;
  byte_size: number;
  checksum_sha256: string | null;
  scan_status: "pending" | "content_checked" | "rejected";
  created_at: string;
}

export interface Profile {
  user_id: string;
  display_name: string | null;
  preferred_language: string;
  avatar_url: string | null;
  account_status: "active" | "suspended" | "closed";
  created_at: string;
  updated_at: string;
}

export interface HumanRecord {
  id: string;
  owner_user_id: string;
  record_code: string;
  display_name: string | null;
  birth_date: string | null;
  birth_date_precision: DatePrecision;
  birth_place_label: string | null;
  life_status: LifeStatus;
  evidence_class: EvidenceClass;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface RecordRelationship {
  id: string;
  record_id: string;
  related_record_id: string | null;
  relationship_label: string;
  related_person_label: string | null;
  created_by: string;
  created_at: string;
}

export interface LifeEvent {
  id: string;
  record_id: string;
  event_type: string;
  title: string;
  description: string | null;
  occurred_on: string | null;
  date_precision: DatePrecision;
  place_label: string | null;
  visibility: "private";
  evidence_class: "self_confirmed";
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface EvidenceItem {
  id: string;
  record_id: string;
  life_event_id: string | null;
  source_type: string;
  source_description: string;
  evidence_reference: string | null;
  submitted_by: string;
  reviewed_at: string | null;
  review_outcome: string | null;
  created_at: string;
}

export interface ArchiveItem {
  id: string;
  record_id: string;
  kind: ArchiveItemKind;
  title: string;
  description: string | null;
  storage_object_path: string;
  mime_type: string | null;
  byte_size: number | null;
  checksum_sha256: string | null;
  visibility: "private";
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ConsentGrant {
  id: string;
  record_id: string;
  purpose: ConsentPurpose;
  decision: ConsentDecision;
  policy_version: string;
  explanation_version: string;
  granted_by: string;
  decided_at: string;
  withdrawn_at: string | null;
  context: Record<string, unknown>;
}

export type StaffRole = "admin" | "moderator" | "atlas_reviewer";
export type StaffStatus = "invited" | "active" | "disabled";

export interface StaffAccount {
  user_id: string;
  email: string;
  display_name: string | null;
  role: StaffRole;
  status: StaffStatus;
  invited_by: string | null;
  invited_at: string;
  activated_at: string | null;
  disabled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RecordAuditEvent {
  id: string;
  record_id: string | null;
  actor_user_id: string | null;
  entity_type: "human_record" | "life_event" | "archive_item" | "consent";
  entity_id: string;
  action: "created" | "updated" | "deleted";
  occurred_at: string;
  request_id: string | null;
}

// Deliberately exclude owner_user_id, record_code, life_status, evidence_class,
// archived_at, created_by, reviewed_at and review_outcome from client inputs.
export type CreateHumanRecordInput = Pick<HumanRecord,
  "display_name" | "birth_date" | "birth_date_precision" | "birth_place_label">;
export type CreateLifeEventInput = Pick<LifeEvent,
  "event_type" | "title" | "description" | "occurred_on" | "date_precision" | "place_label">;
