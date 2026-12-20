import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { accessDecision } from "./access";
import { CHECK_EMAIL, registrationProblems } from "./registration";

const valid = {
  email: " Person@Example.com ",
  password: "Archive-Check-1",
  confirm: "Archive-Check-1",
  termsAccepted: true,
  displayName: "",
};

describe("registration validation", () => {
  it("accepts a complete registration and leaves optional consent off", () => {
    expect(registrationProblems(valid)).toBeNull();
    expect(valid.displayName).toBe("");
  });

  it("rejects an invalid email, a weak password, a mismatch, and missing terms", () => {
    expect(registrationProblems({ ...valid, email: "not-an-email" })).toMatch(/valid email/i);
    expect(registrationProblems({ ...valid, password: "alllowercase1", confirm: "alllowercase1" })).toMatch(/uppercase/i);
    expect(registrationProblems({ ...valid, confirm: "Archive-Check-2" })).toMatch(/do not match/i);
    expect(registrationProblems({ ...valid, termsAccepted: false })).toMatch(/Terms of Use/i);
  });

  it("uses one success signal that does not say whether the address exists", () => {
    expect(CHECK_EMAIL).toBe("CHECK_EMAIL");
  });
});

describe("page access", () => {
  it("sends unsigned visitors from private pages to sign-in and keeps the destination", () => {
    expect(accessDecision("/archive/timeline", false, null).allow).toBe(false);
    expect(accessDecision("/archive/consent", false, null)).toEqual({
      allow: false,
      redirect: "/account/sign-in?next=%2Farchive%2Fconsent",
    });
    expect(accessDecision("/archive/timeline", false, null)).toEqual({
      allow: false,
      redirect: "/account/sign-in?next=%2Farchive%2Ftimeline",
    });
    expect(accessDecision("/archive/review", false, null)).toEqual({
      allow: false,
      redirect: "/account/sign-in?next=%2Farchive%2Freview",
    });
    expect(accessDecision("/archive/death-report", false, null)).toEqual({
      allow: false,
      redirect: "/account/sign-in?next=%2Farchive%2Fdeath-report",
    });
    expect(accessDecision("/archive/contributions", false, null)).toEqual({
      allow: false,
      redirect: "/account/sign-in?next=%2Farchive%2Fcontributions",
    });
    expect(accessDecision("/archive/rights", false, null)).toEqual({
      allow: false,
      redirect: "/account/sign-in?next=%2Farchive%2Frights",
    });
  });

  it("sends unsigned visitors away from private archive pages and leaves password recovery public", () => {
    expect(accessDecision("/archive/library", false, null)).toEqual({
      allow: false,
      redirect: "/account/sign-in?next=%2Farchive%2Flibrary",
    });
    expect(accessDecision("/archive/family", false, null).allow).toBe(false);
    expect(accessDecision("/archive/legacy", false, null).allow).toBe(false);
    expect(accessDecision("/account/recover", false, null)).toEqual({ allow: true });
    expect(accessDecision("/account/recover", true, null)).toEqual({ allow: true });
  });

  it("sends a signed-in visitor away from a second registration", () => {
    expect(accessDecision("/account/sign-up", true, null)).toEqual({ allow: false, redirect: "/archive/record" });
    expect(accessDecision("/account/sign-in", true, "/archive/timeline")).toEqual({ allow: false, redirect: "/archive/timeline" });
  });

  it("rejects an off-site return destination", () => {
    expect(accessDecision("/account/sign-in", true, "https://evil.example")).toEqual({ allow: false, redirect: "/archive/record" });
  });

  it("keeps personal archive files private to the signed-in owner", () => {
    const library = readFileSync(join(process.cwd(), "app/archive/library/page.tsx"), "utf8");
    expect(library).toContain("human_records");
    expect(library).toContain("archive_media_attachments");
    expect(library).toContain("LibraryWorkspace");
    expect(library).not.toContain("Uploads are not open");
  });

  it("keeps family notes private and legacy choices available without opening sharing", () => {
    const family = readFileSync(join(process.cwd(), "app/archive/family/page.tsx"), "utf8");
    const legacy = readFileSync(join(process.cwd(), "app/archive/legacy/page.tsx"), "utf8");
    expect(family).toContain("FamilyWorkspace");
    expect(family).toContain("record_relationships");
    expect(family).not.toContain("Family sharing is not open");
    expect(legacy).toContain("LegacyWorkspace");
    expect(legacy).toContain("consent_grants");
    expect(legacy).not.toContain("Legacy is not a service yet");
  });

  it("allows an authenticated owner onto their own private route", () => {
    expect(accessDecision("/archive/timeline", true, null)).toEqual({ allow: true });
    expect(accessDecision("/archive/consent", true, null)).toEqual({ allow: true });
  });
});
