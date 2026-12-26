export function contributionStatusLabel(visibility: string, moderationStatus: string, attested = true) {
  void attested;
  if (visibility === "private" && moderationStatus === "draft") return "Private draft";
  if (moderationStatus === "pending_review") return "Waiting for human review";
  if (moderationStatus === "published") return "Published";
  if (moderationStatus === "returned") return "Returned for revision";
  if (moderationStatus === "hidden") return "Hidden after review";
  if (moderationStatus === "removed") return "Removed after review";
  return moderationStatus.replaceAll("_", " ");
}
