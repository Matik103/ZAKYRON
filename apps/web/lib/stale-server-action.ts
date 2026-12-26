const STALE_ACTION_MARKERS = [
  "was not found on the server",
  "failed-to-find-server-action",
  "UnrecognizedActionError",
];

export const STALE_ACTION_RELOAD_KEY = "zakyron-stale-action-reload";

export function isStaleServerAction(error: unknown) {
  if (!error) return false;
  if (typeof error === "string") return STALE_ACTION_MARKERS.some((marker) => error.includes(marker));
  if (typeof error !== "object") return false;
  const candidate = error as { name?: unknown; message?: unknown; digest?: unknown };
  return [candidate.name, candidate.message, candidate.digest].some((value) =>
    typeof value === "string" && STALE_ACTION_MARKERS.some((marker) => value.includes(marker)),
  );
}

export function recoverStaleServerAction() {
  if (typeof window === "undefined") return false;
  try {
    if (window.sessionStorage.getItem(STALE_ACTION_RELOAD_KEY) === "1") return false;
    window.sessionStorage.setItem(STALE_ACTION_RELOAD_KEY, "1");
  } catch {
    // Reload even when session storage is unavailable.
  }
  window.location.reload();
  return true;
}
