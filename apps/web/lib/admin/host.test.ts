import { describe, expect, it } from "vitest";
import { isAdminHost, isAdminSurfacePath, mapAdminHostPath, safeAdminNextPath } from "./host";
import { staffLandingPath } from "./nav";
import { accessDecision } from "@/lib/auth/access";
import { authNextPath, destinationForSession } from "@/lib/auth/destination";

describe("admin host routing", () => {
  it("recognises the dedicated admin hosts", () => {
    expect(isAdminHost("admin.zakyron.org")).toBe(true);
    expect(isAdminHost("admin.localhost:3000")).toBe(true);
    expect(isAdminHost("zakyron.org")).toBe(false);
  });

  it("treats internal admin routes as the staff surface", () => {
    expect(isAdminSurfacePath("/admin")).toBe(true);
    expect(isAdminSurfacePath("/admin/sign-in")).toBe(true);
    expect(isAdminSurfacePath("/about")).toBe(false);
  });

  it("maps the admin host onto the internal admin routes and blocks sign-up", () => {
    expect(mapAdminHostPath("/")).toEqual({ pathname: "/admin" });
    expect(mapAdminHostPath("/sign-in")).toEqual({ pathname: "/admin/sign-in" });
    expect(mapAdminHostPath("/perspectives")).toEqual({ pathname: "/admin/perspectives" });
    expect(mapAdminHostPath("/account/sign-up")).toEqual({ pathname: "/admin/sign-in", redirect: "/admin/sign-in" });
  });

  it("keeps admin return paths on the admin surface", () => {
    expect(safeAdminNextPath("/admin/corrections")).toBe("/admin/corrections");
    expect(safeAdminNextPath("/archive/record")).toBe("/admin");
    expect(safeAdminNextPath("https://evil.example")).toBe("/admin");
  });
});

describe("admin page access", () => {
  it("sends unsigned visitors from the admin console to admin sign-in", () => {
    expect(accessDecision("/admin", false, null)).toEqual({
      allow: false,
      redirect: "/admin/sign-in?next=%2Fadmin",
    });
    expect(accessDecision("/admin/corrections", false, null).allow).toBe(false);
  });

  it("keeps admin sign-in and password setup public and blocks admin sign-up", () => {
    expect(accessDecision("/admin/sign-in", false, null)).toEqual({ allow: true });
    expect(accessDecision("/admin/set-password", false, null)).toEqual({ allow: true });
    expect(accessDecision("/admin/sign-up", false, null)).toEqual({
      allow: false,
      redirect: "/admin/sign-in",
    });
  });

  it("sends a signed-in visitor away from a second admin sign-in", () => {
    expect(accessDecision("/admin/sign-in", true, "/admin/atlas")).toEqual({
      allow: false,
      redirect: "/admin/atlas",
    });
  });

  it("sends a signed-in staff account from public sign-in to the admin dashboard", () => {
    expect(accessDecision("/account/sign-in", true, "/archive/record", "/admin")).toEqual({
      allow: false,
      redirect: "/admin",
    });
    expect(accessDecision("/account/sign-up", true, null, "/admin/set-password")).toEqual({
      allow: false,
      redirect: "/admin/set-password",
    });
  });

  it("keeps invited staff on the password form until setup is complete", () => {
    expect(accessDecision("/", true, null, "/admin/set-password")).toEqual({
      allow: false,
      redirect: "/admin/set-password",
    });
    expect(accessDecision("/account/update-password", true, null, "/admin/set-password")).toEqual({
      allow: false,
      redirect: "/admin/set-password",
    });
    expect(accessDecision("/admin/set-password", true, null, "/admin/set-password")).toEqual({ allow: true });
    expect(accessDecision("/admin/sign-in", true, "/admin", "/admin/set-password")).toEqual({
      allow: false,
      redirect: "/admin/set-password",
    });
  });

  it("sends an active staff account from the public home page to the admin dashboard", () => {
    expect(accessDecision("/", true, null, "/admin")).toEqual({
      allow: false,
      redirect: "/admin",
    });
  });

  it("keeps a signed-in standard account on the archive after public sign-in", () => {
    expect(accessDecision("/account/sign-in", true, "/archive/record")).toEqual({
      allow: false,
      redirect: "/archive/record",
    });
  });
});

describe("auth recovery landing", () => {
  it("keeps recovery return paths on known app routes", () => {
    expect(authNextPath("/admin/set-password")).toBe("/admin/set-password");
    expect(authNextPath("/account/update-password")).toBe("/account/update-password");
    expect(authNextPath("https://evil.example")).toBe("/archive/record");
  });

  it("opens the staff password form after a recovery session", () => {
    expect(destinationForSession("/account/update-password", true, "/admin/set-password")).toBe("/admin/set-password");
    expect(destinationForSession("/archive/record", true, "/admin")).toBe("/admin/set-password");
    expect(destinationForSession("/account/update-password", true, null)).toBe("/account/update-password");
  });

  it("keeps the hash completion routes available while staff password setup is pending", () => {
    expect(accessDecision("/auth/complete", true, null, "/admin/set-password")).toEqual({ allow: true });
    expect(accessDecision("/auth/session", false, null)).toEqual({ allow: true });
  });
});

describe("staff landing", () => {
  it("routes invited staff to password setup and active staff to the dashboard", () => {
    expect(staffLandingPath({ status: "invited" })).toBe("/admin/set-password");
    expect(staffLandingPath({ status: "active" })).toBe("/admin");
    expect(staffLandingPath({ status: "disabled" })).toBeNull();
    expect(staffLandingPath(null)).toBeNull();
  });
});
