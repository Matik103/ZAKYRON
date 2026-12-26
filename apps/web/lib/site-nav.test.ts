import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { archiveHome, exploreAtlas, footerNavigation, isCurrentPath, primaryNavigation, signIn, signOutLabel } from "./site-nav";

const headerLabels = primaryNavigation.map((link) => link.label);

describe("site navigation", () => {
  it("keeps the desktop header to the public path and the Atlas action", () => {
    expect(headerLabels).toEqual(["Human Atlas", "Programmes", "Human Perspectives", "Research", "How it works"]);
    expect(headerLabels).not.toContain("About");
    expect(headerLabels).not.toContain("Methodology");
    expect(headerLabels).not.toContain("Mission");
    expect(headerLabels).not.toContain("Governance");
    expect(headerLabels).not.toContain("Privacy");
    expect(headerLabels).not.toContain("Contact");
    expect(exploreAtlas.href).toBe("/atlas");
    expect(signIn.href).toBe("/account/sign-in");
    expect(archiveHome).toEqual({ href: "/archive/record", label: "Your archive" });
    expect(signOutLabel).toBe("Sign out");
  });

  it("keeps archive navigation labels unique", () => {
    const nav = readFileSync(join(process.cwd(), "components/archive-nav.tsx"), "utf8");
    const linksBlock = nav.slice(nav.indexOf("const links"), nav.indexOf("export function ArchiveNav"));
    const labels = [...linksBlock.matchAll(/label: "([^"]+)"/g)].map((match) => match[1]);
    expect(labels.filter((label) => label === "My Contributions")).toHaveLength(1);
    expect(labels).toContain("Legacy & Continuity");
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("moves institutional pages into the footer and only lists pages that exist", () => {
    const hrefs = Object.values(footerNavigation).flat().map((link) => link.href);
    expect(footerNavigation.explore.map((link) => link.label)).toEqual(["Human Atlas", "Human Archive", "Programmes", "Human Perspectives", "Research", "How it works"]);
    expect(footerNavigation.institution.map((link) => link.label)).toEqual(["Mission", "Methodology", "Governance", "About"]);
    expect(footerNavigation.policies.map((link) => link.label)).toEqual(["Privacy", "Terms of Use", "Consent", "Security"]);
    expect(footerNavigation.connect.map((link) => link.label)).toEqual(["Contact", "Sign in", "Create an account"]);
    expect(hrefs).not.toContain("/data-protection");
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("marks a section current without treating the homepage as every page", () => {
    expect(isCurrentPath("/research/mortality", "/research")).toBe(true);
    expect(isCurrentPath("/about", "/about")).toBe(true);
    expect(isCurrentPath("/atlas", "/research")).toBe(false);
  });
});
