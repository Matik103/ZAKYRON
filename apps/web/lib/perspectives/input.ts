import {
  EVIDENCE_KINDS,
  isValidProgrammePair,
  programmeFor,
  type EvidenceKind,
  type ProgrammeField,
} from "@/lib/programmes/taxonomy";

export const CONTRIBUTION_TYPES = ["reflection", "question", "idea", "proposal"] as const;
export const CONTRIBUTION_TOPICS = [
  "Human dignity and rights",
  "Society and governance",
  "Education and learning",
  "Health and wellbeing",
  "Work and economic life",
  "Family and relationships",
  "Culture and identity",
  "Science and technology",
  "Environment and future generations",
  "Philosophy and meaning",
  "Peace and conflict",
  "Community and belonging",
] as const;
export const REPORT_REASONS = ["harassment", "privacy", "threat", "spam", "misinformation", "copyright", "other"] as const;
export const PAGE_SIZE = 12;

export function cleanText(value: FormDataEntryValue | null, max: number) {
  return String(value ?? "")
    .replace(/\u0000/g, "")
    .replace(/[^\S\n]+/g, " ")
    .trim()
    .slice(0, max);
}

export function optionalText(value: FormDataEntryValue | null, max: number) {
  const text = cleanText(value, max);
  return text.length ? text : null;
}

export function searchQuery(value: string | undefined) {
  return (value ?? "")
    .replace(/[%_,.()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export type ContributionFields = {
  type: string;
  title: string;
  body: string;
  topic: string;
  visibility: string;
  displayName: string;
  programme: string;
  subcategory: string;
  sourceNote: string | null;
  evidenceKind: EvidenceKind | null;
  geographicContext: string | null;
  referencesNote: string | null;
  rightsNote: string | null;
  uncertaintyNote: string | null;
  institutionalContext: string | null;
  timeHorizon: string | null;
};

export function readContributionFields(formData: FormData): ContributionFields {
  const evidence = cleanText(formData.get("evidenceKind"), 40);
  return {
    type: cleanText(formData.get("type"), 20),
    title: cleanText(formData.get("title"), 180),
    body: cleanText(formData.get("body"), 20000),
    topic: cleanText(formData.get("topic"), 100),
    visibility: cleanText(formData.get("visibility"), 20),
    displayName: cleanText(formData.get("displayName"), 120),
    programme: cleanText(formData.get("programme"), 40),
    subcategory: cleanText(formData.get("subcategory"), 60),
    sourceNote: optionalText(formData.get("sourceNote"), 2000),
    evidenceKind: EVIDENCE_KINDS.some((item) => item.value === evidence) ? (evidence as EvidenceKind) : null,
    geographicContext: optionalText(formData.get("geographicContext"), 240),
    referencesNote: optionalText(formData.get("referencesNote"), 4000),
    rightsNote: optionalText(formData.get("rightsNote"), 2000),
    uncertaintyNote: optionalText(formData.get("uncertaintyNote"), 2000),
    institutionalContext: optionalText(formData.get("institutionalContext"), 2000),
    timeHorizon: optionalText(formData.get("timeHorizon"), 240),
  };
}

export function validateContributionFields(fields: ContributionFields, formData: FormData) {
  if (!CONTRIBUTION_TYPES.includes(fields.type as (typeof CONTRIBUTION_TYPES)[number])) return "Choose a valid contribution type.";
  if (fields.title.length < 3 || fields.body.length < 20) return "Add a title and at least 20 characters of context.";
  if (!CONTRIBUTION_TOPICS.includes(fields.topic as (typeof CONTRIBUTION_TOPICS)[number])) return "Choose a valid topic.";
  if (fields.visibility !== "private" && fields.visibility !== "public") return "Choose a valid visibility.";
  if (!isValidProgrammePair(fields.programme, fields.subcategory)) return "Choose a valid programme and subcategory.";
  if (fields.visibility === "public" && formData.get("humanAuthorship") !== "yes") return "Confirm that your submission is human-authored and not AI-generated.";
  if (fields.visibility === "public" && formData.get("confirmPublic") !== "yes") return "Confirm the public submission notice.";
  const programme = programmeFor(fields.programme);
  if (fields.visibility === "public" && programme?.fields.includes("evidenceKind") && !fields.evidenceKind) {
    return "Say what kind of evidence this contribution uses.";
  }
  return null;
}

export function contributionWritePayload(fields: ContributionFields, publicSubmission: boolean) {
  return {
    contribution_type: fields.type,
    title: fields.title,
    body: fields.body,
    topic: fields.topic,
    programme_key: fields.programme,
    subcategory_key: fields.subcategory,
    visibility: fields.visibility,
    moderation_status: publicSubmission ? "pending_review" : "draft",
    public_display_name: publicSubmission ? fields.displayName || "A ZAKYRON contributor" : null,
    publication_notice_version: publicSubmission ? "human-perspectives-publication-v1" : null,
    publication_confirmed_at: publicSubmission ? new Date().toISOString() : null,
    ...(publicSubmission
      ? {
          human_authorship_attested: true,
          authorship_notice_version: "human-authorship-v1",
          authorship_attested_at: new Date().toISOString(),
        }
      : {}),
    source_note: fields.sourceNote,
    evidence_kind: fields.evidenceKind,
    geographic_context: fields.geographicContext,
    references_note: fields.referencesNote,
    rights_note: fields.rightsNote,
    uncertainty_note: fields.uncertaintyNote,
    institutional_context: fields.institutionalContext,
    time_horizon: fields.timeHorizon,
  };
}

export function fieldLabel(field: ProgrammeField) {
  switch (field) {
    case "sourceNote":
      return "Source or attribution";
    case "evidenceKind":
      return "Kind of evidence";
    case "geographicContext":
      return "Geographic context";
    case "referencesNote":
      return "References a reader can examine";
    case "rightsNote":
      return "Consent, ownership and preservation rights";
    case "uncertaintyNote":
      return "What remains uncertain";
    case "institutionalContext":
      return "Public institutional context";
    case "timeHorizon":
      return "Time horizon";
  }
}
