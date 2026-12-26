export type DatePrecision = "day" | "month" | "year" | "approximate" | "unknown";
export type ConsentPurpose = "archive" | "family_access" | "health_data" | "research" | "media" | "legacy_preserve" | "legacy_remember" | "legacy_interact";
export type ConsentDecision = "granted" | "withdrawn";

export const DATE_PRECISIONS: DatePrecision[] = ["day", "month", "year", "approximate", "unknown"];

export const DATE_PRECISION_LABELS: Record<DatePrecision, string> = {
  day: "Exact day",
  month: "Month and year",
  year: "Year only",
  approximate: "Approximate",
  unknown: "Unknown",
};

export function pastDateLimit(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export const CONSENT_PURPOSES: { purpose: ConsentPurpose; title: string; detail: string; locked?: boolean }[] = [
  { purpose: "archive", title: "Preserve this record", detail: "Keep the provisional record you create. This does not publish it or open it to research." },
  { purpose: "family_access", title: "Family access", detail: "Record that you may later choose a separate sharing workflow. Turning this on does not open your archive to relatives." },
  { purpose: "health_data", title: "Health information", detail: "A separate permission for health details. This archive does not collect health information." },
  { purpose: "research", title: "Research use", detail: "Allow an approved study to request a de-identified form later. Account creation does not grant this." },
  { purpose: "media", title: "Photographs and recordings", detail: "Allow private photographs, documents, audio, and video to be stored with this record. Files stay private." },
  { purpose: "legacy_preserve", title: "Legacy preservation", detail: "Record that selected original material may be kept after death. Heir access is not scheduled from this choice alone." },
  { purpose: "legacy_remember", title: "Legacy remembrance", detail: "Record that designated people may later open selected original memories. This does not create a likeness or open access today." },
  { purpose: "legacy_interact", title: "Generated likeness", detail: "Unavailable. A generated representation is not offered and cannot be consented to here.", locked: true },
];

export const POLICY_VERSION = "2026-12-12";
export const EXPLANATION_VERSION = "archive-consent-v1";

export const EVENT_TYPES = ["birth", "death_report", "move", "relationship", "work", "learning", "loss", "contribution", "other"] as const;

export class InputError extends Error {}

function cleanText(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length > max) throw new InputError("That text is too long.");
  return text;
}

export function optionalLabel(value: string, max = 160): string | null {
  const text = cleanText(value, max);
  return text.length === 0 ? null : text;
}

export function requiredLabel(value: string, max: number): string {
  const text = cleanText(value, max);
  if (text.length === 0) throw new InputError("A required field is empty.");
  return text;
}

function isRealDate(year: number, month: number, day: number): boolean {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function notFuture(iso: string): void {
  const today = new Date();
  const current = today.toISOString().slice(0, 10);
  if (iso > current) throw new InputError("A date cannot be in the future.");
}

/** Store only the precision the person claimed. Year and month dates use the first day as a storage convention, not a claimed day. */
export function normalizeDate(precision: string, raw: string): { precision: DatePrecision; iso: string | null } {
  if (!DATE_PRECISIONS.includes(precision as DatePrecision)) throw new InputError("Choose a date precision.");
  const kind = precision as DatePrecision;
  const value = raw.trim();
  if (kind === "unknown") {
    if (value) throw new InputError("An unknown date cannot include a calendar value.");
    return { precision: kind, iso: null };
  }
  if (!value) {
    if (kind === "approximate") return { precision: kind, iso: null };
    throw new InputError("Enter a date, or mark it unknown.");
  }
  if (kind === "year" || (kind === "approximate" && /^\d{4}$/.test(value))) {
    const year = Number(value.slice(0, 4));
    if (!Number.isInteger(year) || year < 1800) throw new InputError("Enter a plausible year.");
    const iso = `${String(year).padStart(4, "0")}-01-01`;
    notFuture(iso);
    return { precision: kind === "approximate" ? "approximate" : "year", iso };
  }
  if (kind === "month" || (kind === "approximate" && /^\d{4}-\d{2}$/.test(value))) {
    const match = /^(\d{4})-(\d{2})$/.exec(value);
    if (!match) throw new InputError("Enter a month as YYYY-MM.");
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month < 1 || month > 12 || year < 1800) throw new InputError("Enter a real month.");
    const iso = `${match[1]}-${match[2]}-01`;
    notFuture(iso);
    return { precision: kind === "approximate" ? "approximate" : "month", iso };
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new InputError("Enter a full date as YYYY-MM-DD.");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isRealDate(year, month, day) || year < 1800) throw new InputError("Enter a real date.");
  notFuture(value);
  return { precision: kind === "approximate" ? "approximate" : "day", iso: value };
}

export function dateInputValue(precision: DatePrecision, iso: string | null): string {
  if (!iso || precision === "unknown") return "";
  if (precision === "year") return iso.slice(0, 4);
  if (precision === "month") return iso.slice(0, 7);
  return iso;
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function formatDay(iso: string): string {
  const year = iso.slice(0, 4);
  const month = MONTH_NAMES[Number(iso.slice(5, 7)) - 1];
  const day = Number(iso.slice(8, 10));
  if (!month || !day) return iso;
  return `${day} ${month} ${year}`;
}

export function formatStoredDate(precision: DatePrecision, iso: string | null): string {
  if (!iso || precision === "unknown") return "Unknown";
  if (precision === "year") return iso.slice(0, 4);
  if (precision === "month") {
    const month = MONTH_NAMES[Number(iso.slice(5, 7)) - 1];
    return month ? `${month} ${iso.slice(0, 4)}` : iso.slice(0, 7);
  }
  if (precision === "approximate") return `About ${iso.length >= 10 ? formatDay(iso) : iso}`;
  return iso.length >= 10 ? formatDay(iso) : iso;
}

export function consentDecisionFor(purpose: ConsentPurpose, enabled: boolean): ConsentDecision {
  if (purpose === "legacy_interact") {
    if (enabled) throw new InputError("A generated likeness cannot be consented to.");
    return "withdrawn";
  }
  return enabled ? "granted" : "withdrawn";
}

export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return "/archive/record";
  }
  return value;
}
