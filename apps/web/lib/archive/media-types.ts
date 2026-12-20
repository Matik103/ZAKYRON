export type ArchiveMediaParent =
  | "human_record"
  | "life_event"
  | "evidence_item"
  | "death_report"
  | "perspective_contribution"
  | "correction_request";

export type ArchiveMediaInput = {
  path: string;
  name: string;
  mimeType: string;
  byteSize: number;
};
