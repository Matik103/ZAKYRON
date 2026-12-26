export const AUTHORSHIP_NOTICE_VERSION = "human-authorship-v1";
export const PUBLICATION_NOTICE_VERSION = "human-perspectives-publication-v1";

export const PROGRAMME_KEYS = [
  "human_voice",
  "human_memory",
  "human_life",
  "planet",
  "human_knowledge",
  "human_cooperation",
  "human_future",
] as const;

export type ProgrammeKey = (typeof PROGRAMME_KEYS)[number];

export type ProgrammeField =
  | "sourceNote"
  | "evidenceKind"
  | "geographicContext"
  | "referencesNote"
  | "rightsNote"
  | "uncertaintyNote"
  | "institutionalContext"
  | "timeHorizon";

export type EvidenceKind =
  | "documented_event"
  | "verified_record"
  | "estimate"
  | "official_statistic"
  | "reported_information"
  | "community_knowledge";

export const EVIDENCE_KINDS: { value: EvidenceKind; label: string }[] = [
  { value: "documented_event", label: "Documented event" },
  { value: "verified_record", label: "Verified record" },
  { value: "estimate", label: "Estimate" },
  { value: "official_statistic", label: "Official statistic" },
  { value: "reported_information", label: "Reported information" },
  { value: "community_knowledge", label: "Community knowledge" },
];

export type Subcategory = {
  key: string;
  label: string;
};

export type Programme = {
  key: ProgrammeKey;
  slug: string;
  label: string;
  shortLabel: string;
  purpose: string;
  contributionLead: string;
  editorialNote: string;
  privacyNote: string;
  fields: ProgrammeField[];
  subcategories: Subcategory[];
};

export const PROGRAMMES: Programme[] = [
  {
    key: "human_voice",
    slug: "human-voice",
    label: "Human Voice",
    shortLabel: "Voice",
    purpose:
      "Human Voice holds lived experience, community representation, displacement, public deliberation and voices that are too often missing from official records. Contributions remain private until a person reviews them.",
    contributionLead:
      "Share an experience, a community perspective, or a question that belongs in public conversation. You do not need to speak for anyone else.",
    editorialNote:
      "Publication requires editorial review. Staff decide whether a submission is human-authored. ZAKYRON does not publish AI-generated submissions.",
    privacyNote:
      "Do not include another person’s private information without permission. Precise locations, identity documents and medical details should stay out of public contributions.",
    fields: ["sourceNote", "uncertaintyNote"],
    subcategories: [
      { key: "lived_experience", label: "Lived experience and personal perspectives" },
      { key: "community_voice", label: "Community voice and representation" },
      { key: "displacement", label: "Refugee and displacement experiences" },
      { key: "intergenerational_dialogue", label: "Intergenerational dialogue" },
      { key: "public_deliberation", label: "Public dialogue and deliberation" },
      { key: "underrepresented_voices", label: "Underrepresented and marginalised voices" },
      { key: "civic_participation", label: "Civic participation and shared decision-making" },
    ],
  },
  {
    key: "human_memory",
    slug: "human-memory",
    label: "Human Memory",
    shortLabel: "Memory",
    purpose:
      "Human Memory supports oral history, testimony, family and local history, cultural heritage, displacement records, digital preservation and historical collections. Memory is held with attribution, consent and preservation rights.",
    contributionLead:
      "Contribute a memory, testimony or collection note. Name the source, the people who hold rights in the material, and any limits on reuse.",
    editorialNote:
      "A published memory is not a verified historical finding. Review checks dignity, consent and attribution before anything becomes public.",
    privacyNote:
      "Family stories can identify living people. Share only what you have the right to share, and keep private archive material out of public submissions.",
    fields: ["sourceNote", "rightsNote", "uncertaintyNote"],
    subcategories: [
      { key: "oral_history", label: "Oral history and testimony" },
      { key: "family_history", label: "Family and genealogy history" },
      { key: "community_history", label: "Local and community history" },
      { key: "cultural_heritage", label: "Cultural heritage and traditions" },
      { key: "displacement_records", label: "Displacement and lost records" },
      { key: "digital_preservation", label: "Digital preservation and stewardship" },
      { key: "historical_collections", label: "Historical collections and archives" },
    ],
  },
  {
    key: "human_life",
    slug: "human-life",
    label: "Human Life",
    shortLabel: "Life",
    purpose:
      "Human Life covers birth and mortality information, longevity, ageing, demographic change, preventable mortality, health inequality, maternal and child health, and vital-statistics methodology.",
    contributionLead:
      "Describe a documented event, a reported observation, or a question about how lives are counted. Archive records are not population statistics.",
    editorialNote:
      "Every public Human Life contribution must say what kind of evidence it is. A personal record is never presented as a complete count of births, deaths or population.",
    privacyNote:
      "Do not publish identifiable health information, civil-registration numbers, or another person’s vital records.",
    fields: ["evidenceKind", "sourceNote", "uncertaintyNote"],
    subcategories: [
      { key: "birth_registration", label: "Birth registration and vital statistics" },
      { key: "mortality", label: "Mortality and causes of death" },
      { key: "longevity", label: "Longevity and ageing" },
      { key: "demographic_change", label: "Demographic change and population" },
      { key: "preventable_mortality", label: "Preventable mortality" },
      { key: "health_inequity", label: "Health inequality and access" },
      { key: "vital_statistics", label: "Vital-statistics methodology" },
      { key: "maternal_child_health", label: "Maternal and child health" },
    ],
  },
  {
    key: "planet",
    slug: "humanity-and-the-planet",
    label: "Humanity and the Planet",
    shortLabel: "Planet",
    purpose:
      "Humanity and the Planet holds environmental knowledge and community submissions on climate, biodiversity, pollution, water, food security, resilience, conservation and restoration.",
    contributionLead:
      "Describe the environmental question, the community impact, and the source of what you know. Use a region or place name only when it is safe to share.",
    editorialNote:
      "Geographic context should help readers understand the issue. It must not expose a contributor’s home, refuge or precise location.",
    privacyNote:
      "Do not include coordinates, household addresses, or details that would identify people at risk.",
    fields: ["geographicContext", "sourceNote", "evidenceKind", "uncertaintyNote"],
    subcategories: [
      { key: "climate", label: "Climate change and adaptation" },
      { key: "biodiversity", label: "Biodiversity and ecosystems" },
      { key: "pollution", label: "Pollution and environmental health" },
      { key: "water", label: "Water security" },
      { key: "food_resources", label: "Food and resource security" },
      { key: "community_resilience", label: "Community resilience and local environmental knowledge" },
      { key: "restoration", label: "Conservation and ecological restoration" },
    ],
  },
  {
    key: "human_knowledge",
    slug: "human-knowledge",
    label: "Human Knowledge",
    shortLabel: "Knowledge",
    purpose:
      "Human Knowledge supports research questions, accessible knowledge, public science, cross-disciplinary work, expert dialogue, references, evidence literacy and knowledge stewardship.",
    contributionLead:
      "Ask a research question or share a public explanation. Name the sources a reader can examine, and say what remains uncertain.",
    editorialNote:
      "A published question or explanation is not an institutional research finding. References and limits of evidence stay visible.",
    privacyNote:
      "Do not upload restricted datasets, confidential peer review, or personal information gathered without consent.",
    fields: ["referencesNote", "sourceNote", "uncertaintyNote"],
    subcategories: [
      { key: "open_knowledge", label: "Open and accessible knowledge" },
      { key: "public_science", label: "Public science and research literacy" },
      { key: "interdisciplinary_research", label: "Cross-disciplinary research" },
      { key: "community_expert_dialogue", label: "Community knowledge and expert dialogue" },
      { key: "knowledge_stewardship", label: "Knowledge stewardship" },
      { key: "research_methods", label: "Research methods and evidence literacy" },
    ],
  },
  {
    key: "human_cooperation",
    slug: "human-cooperation",
    label: "Human Cooperation",
    shortLabel: "Cooperation",
    purpose:
      "Human Cooperation supports institutional collaboration, ethical partnerships, research governance, capacity building, community-led partnerships and independent oversight.",
    contributionLead:
      "Propose a collaboration or describe a governance question. Public text should not expose private partner information.",
    editorialNote:
      "A published proposal is an invitation to consider a partnership. It is not an agreement, endorsement or grant of access to private archives.",
    privacyNote:
      "Do not name private contacts, unpublished agreements, or partner records that are not already public.",
    fields: ["institutionalContext", "sourceNote", "uncertaintyNote"],
    subcategories: [
      { key: "ethical_partnerships", label: "Ethical partnerships" },
      { key: "institutional_collaboration", label: "Institutional collaboration" },
      { key: "research_governance", label: "Research and data governance" },
      { key: "capacity_building", label: "Capacity building and shared capability" },
      { key: "oversight", label: "Independent oversight and accountability" },
      { key: "community_partnerships", label: "Community-led partnerships" },
    ],
  },
  {
    key: "human_future",
    slug: "human-future",
    label: "Human Future",
    shortLabel: "Future",
    purpose:
      "Human Future holds long-term questions about future generations, emerging technology governance, institutional continuity, human development and intergenerational responsibility.",
    contributionLead:
      "Share a long-term question, a responsibility toward future generations, or a perspective on technology and human agency.",
    editorialNote:
      "Future-facing contributions are reviewed as human perspectives. They are not forecasts issued by ZAKYRON.",
    privacyNote:
      "Do not include confidential institutional plans, security-sensitive technical detail, or another person’s private future.",
    fields: ["timeHorizon", "sourceNote", "uncertaintyNote"],
    subcategories: [
      { key: "future_generations", label: "Future generations and long-term wellbeing" },
      { key: "technology_agency", label: "Technology, AI and human agency" },
      { key: "institutional_continuity", label: "Institutional continuity and stewardship" },
      { key: "long_term_development", label: "Long-term human development" },
      { key: "future_technology_governance", label: "Governance of emerging technologies" },
      { key: "intergenerational_equity", label: "Intergenerational equity and responsibility" },
    ],
  },
];

export const PROGRAMME_BY_KEY = Object.fromEntries(PROGRAMMES.map((programme) => [programme.key, programme])) as Record<
  ProgrammeKey,
  Programme
>;

export const PROGRAMME_BY_SLUG = Object.fromEntries(PROGRAMMES.map((programme) => [programme.slug, programme])) as Record<
  string,
  Programme
>;

export const ALL_SUBCATEGORY_KEYS = PROGRAMMES.flatMap((programme) =>
  programme.subcategories.map((subcategory) => `${programme.key}:${subcategory.key}`),
);

export function isProgrammeKey(value: string): value is ProgrammeKey {
  return PROGRAMME_KEYS.includes(value as ProgrammeKey);
}

export function programmeFor(key: string | null | undefined) {
  return key && isProgrammeKey(key) ? PROGRAMME_BY_KEY[key] : null;
}

export function subcategoryLabel(programmeKey: string | null | undefined, subcategoryKey: string | null | undefined) {
  const programme = programmeFor(programmeKey);
  return programme?.subcategories.find((item) => item.key === subcategoryKey)?.label ?? null;
}

export function isValidProgrammePair(programmeKey: string, subcategoryKey: string) {
  const programme = programmeFor(programmeKey);
  return Boolean(programme?.subcategories.some((item) => item.key === subcategoryKey));
}

export function programmePath(programme: Programme, subcategoryKey?: string) {
  return subcategoryKey ? `/programmes/${programme.slug}/${subcategoryKey}` : `/programmes/${programme.slug}`;
}

export function resolveSubcategory(programme: Programme, value: string) {
  const normalized = value.replace(/-/g, "_");
  return programme.subcategories.find((item) => item.key === value || item.key === normalized);
}
