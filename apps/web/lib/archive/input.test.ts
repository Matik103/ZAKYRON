import { describe, expect, it } from "vitest";
import { DATE_PRECISION_LABELS, consentDecisionFor, formatStoredDate, normalizeDate, pastDateLimit, safeNextPath } from "./input";

describe("archive date precision", () => {
  it("keeps an unknown date empty", () => {
    expect(normalizeDate("unknown", "")).toEqual({ precision: "unknown", iso: null });
    expect(formatStoredDate("unknown", null)).toBe("Unknown");
  });

  it("refuses to invent a day for an unknown date", () => {
    expect(() => normalizeDate("unknown", "1990-01-01")).toThrow(/unknown/i);
  });

  it("stores a year without claiming a day", () => {
    expect(normalizeDate("year", "1984")).toEqual({ precision: "year", iso: "1984-01-01" });
    expect(formatStoredDate("year", "1984-01-01")).toBe("1984");
  });

  it("stores a month on its first day and displays only the month", () => {
    expect(normalizeDate("month", "1984-06")).toEqual({ precision: "month", iso: "1984-06-01" });
    expect(formatStoredDate("month", "1984-06-01")).toBe("June 1984");
    expect(formatStoredDate("month", "1984-06")).toBe("June 1984");
  });

  it("round-trips an exact day", () => {
    expect(normalizeDate("day", "1984-06-15")).toEqual({ precision: "day", iso: "1984-06-15" });
    expect(formatStoredDate("day", "1984-06-15")).toBe("15 June 1984");
  });

  it("labels date precision in plain language and limits calendars to past dates", () => {
    expect(DATE_PRECISION_LABELS.day).toBe("Exact day");
    expect(DATE_PRECISION_LABELS.unknown).toBe("Unknown");
    expect(pastDateLimit(new Date("2026-12-26T15:00:00Z"))).toBe("2026-12-26");
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    expect(() => normalizeDate("day", tomorrow)).toThrow(/future/i);
  });
});

describe("consent boundaries", () => {
  it("defaults a choice to withdrawn when it is off", () => {
    expect(consentDecisionFor("research", false)).toBe("withdrawn");
    expect(consentDecisionFor("archive", true)).toBe("granted");
  });

  it("refuses a granted generated likeness", () => {
    expect(() => consentDecisionFor("legacy_interact", true)).toThrow(/likeness/i);
    expect(consentDecisionFor("legacy_interact", false)).toBe("withdrawn");
  });
});

describe("auth redirects", () => {
  it("allows only same-site paths", () => {
    expect(safeNextPath("/archive/timeline")).toBe("/archive/timeline");
    expect(safeNextPath("https://evil.example")).toBe("/archive/record");
    expect(safeNextPath("//evil.example")).toBe("/archive/record");
  });
});
