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
export const PROPOSAL_STAGES = ["exploring", "discussing", "researching", "testing", "concluded", "archived"] as const;
export type ProposalStage = (typeof PROPOSAL_STAGES)[number];

export const PROPOSAL_STAGE_LABELS: Record<ProposalStage, string> = {
  exploring: "Exploring",
  discussing: "Discussing",
  researching: "Researching",
  testing: "Testing",
  concluded: "Concluded",
  archived: "Archived",
};

const PROPOSAL_TRANSITIONS: Record<ProposalStage, ProposalStage[]> = {
  exploring: ["discussing"],
  discussing: ["exploring", "researching"],
  researching: ["discussing", "testing"],
  testing: ["researching", "concluded"],
  concluded: ["testing", "archived"],
  archived: [],
};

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
  proposalProblem: string;
  proposalApproach: string;
  proposalBeneficiaries: string | null;
  proposalTradeoffs: string | null;
  proposalEvidence: string | null;
  proposalFeedback: string | null;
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
    proposalProblem: cleanText(formData.get("proposalProblem"), 6000),
    proposalApproach: cleanText(formData.get("proposalApproach"), 8000),
    proposalBeneficiaries: optionalText(formData.get("proposalBeneficiaries"), 4000),
    proposalTradeoffs: optionalText(formData.get("proposalTradeoffs"), 5000),
    proposalEvidence: optionalText(formData.get("proposalEvidence"), 4000),
    proposalFeedback: optionalText(formData.get("proposalFeedback"), 2000),
  };
}

export function validateContributionFields(fields: ContributionFields, formData: FormData) {
  if (!CONTRIBUTION_TYPES.includes(fields.type as (typeof CONTRIBUTION_TYPES)[number])) return "Choose a valid contribution type.";
  if (fields.title.length < 3 || fields.body.length < 20) return "Add a title and at least 20 characters of context.";
  if (!CONTRIBUTION_TOPICS.includes(fields.topic as (typeof CONTRIBUTION_TOPICS)[number])) return "Choose a valid topic.";
  if (fields.visibility !== "private" && fields.visibility !== "public") return "Choose a valid visibility.";
  if (!isValidProgrammePair(fields.programme, fields.subcategory)) return "Choose a valid programme and subcategory.";
  if (fields.visibility === "public" && formData.get("confirmPublic") !== "yes") return "Confirm the public submission notice.";
  const programme = programmeFor(fields.programme);
  if (fields.visibility === "public" && programme?.fields.includes("evidenceKind") && !fields.evidenceKind) {
    return "Say what kind of evidence this contribution uses.";
  }
  if (fields.type === "proposal") {
    if (fields.proposalProblem.length < 20) return "Describe the problem or opportunity in at least 20 characters.";
    if (fields.proposalApproach.length < 20) return "Describe the proposed approach in at least 20 characters.";
  }
  return null;
}

export function proposalWritePayload(fields: ContributionFields) {
  return {
    problem: fields.proposalProblem,
    proposed_approach: fields.proposalApproach,
    intended_beneficiaries: fields.proposalBeneficiaries,
    tradeoffs_and_risks: fields.proposalTradeoffs,
    evidence_references: fields.proposalEvidence,
    feedback_requested: fields.proposalFeedback,
  };
}

export function proposalStageLabel(status: string | null | undefined) {
  if (status && status in PROPOSAL_STAGE_LABELS) return PROPOSAL_STAGE_LABELS[status as ProposalStage];
  return "Exploring";
}

export function allowedProposalStages(status: string | null | undefined, moderator = false) {
  const current = (status && PROPOSAL_STAGES.includes(status as ProposalStage) ? status : "exploring") as ProposalStage;
  const next = [...PROPOSAL_TRANSITIONS[current]];
  if (moderator && current !== "archived" && !next.includes("archived")) next.push("archived");
  return next;
}

export function collectionSlugFromTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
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
