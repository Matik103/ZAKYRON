export const previewNotice =
  "Illustrative preview. Not a real person, population estimate, medical record, or operating service.";

export const provenance = {
  source: "Illustrative sample",
  period: "Not a reporting year",
  method: "None. This is a layout sample.",
  limitations: "Not for research, policy, comparison, or clinical use.",
} as const;

export type RegionSample = {
  id: string;
  name: string;
  living: string;
  births: string;
  deaths: string;
  illustrative: true;
};

export const regions: RegionSample[] = [
  {
    id: "coast",
    name: "Coastal example",
    living: "4.2 million",
    births: "61 thousand",
    deaths: "38 thousand",
    illustrative: true,
  },
  {
    id: "highland",
    name: "Highland example",
    living: "1.1 million",
    births: "19 thousand",
    deaths: "9 thousand",
    illustrative: true,
  },
  {
    id: "river",
    name: "River example",
    living: "6.8 million",
    births: "88 thousand",
    deaths: "54 thousand",
    illustrative: true,
  },
];

export const causeSamples = [
  { name: "Circulatory, sample grouping", share: "28" },
  { name: "Respiratory, sample grouping", share: "16" },
  { name: "Injury, sample grouping", share: "11" },
  { name: "Other and unspecified", share: "45" },
] as const;

export const samplePerson = {
  displayName: "Sample person",
  evidence: "Provisional",
  status: "Living",
  birth: "Year unknown. Approximate only.",
  place: "Unspecified",
  identifier: "preview-record-not-a-real-id",
  governmentId: null,
  healthRecords: [] as string[],
  events: [
    {
      id: "beginning",
      when: "Approximate",
      title: "A beginning was recorded",
      audience: "Private",
      detail: "The date is uncertain. This event exists only to show the timeline.",
    },
    {
      id: "move",
      when: "Later",
      title: "A move between places",
      audience: "Private",
      detail: "No street, coordinates, or country are stored.",
    },
    {
      id: "work",
      when: "Later",
      title: "A piece of work shared with family",
      audience: "Family",
      detail: "The audience is a label in this preview. Nobody has been invited.",
    },
  ],
  archive: [
    {
      id: "story",
      title: "A short written memory",
      kind: "Story",
      audience: "Private",
      detail: "Sample text. It does not describe a real life.",
    },
  ],
  family: [
    {
      id: "sibling",
      relation: "Sibling",
      name: "Sample connection",
      access: "No access granted",
    },
  ],
} as const;
