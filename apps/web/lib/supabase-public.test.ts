import { describe, expect, it } from "vitest";
import { isPublicClientKey, readPublicConfig } from "./supabase-public";

function jwt(role: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify({ role })).toString("base64url");
  return `${header}.${body}.signature`;
}

describe("public supabase config", () => {
  it("accepts the anon client key and ignores no privileged material", () => {
    const config = readPublicConfig({
      url: "https://knkxdzaglerpytxafmjv.supabase.co",
      anonKey: jwt("anon"),
      privilegedReady: true,
      databaseReady: true,
    });
    expect(config?.url).toBe("https://knkxdzaglerpytxafmjv.supabase.co");
    expect(config?.privilegedReady).toBe(true);
    expect(config?.databaseReady).toBe(true);
    expect(isPublicClientKey(jwt("anon"))).toBe(true);
  });

  it("refuses a service role key or a payload that includes one", () => {
    expect(isPublicClientKey(jwt("service_role"))).toBe(false);
    expect(isPublicClientKey("sb_secret_example")).toBe(false);
    expect(
      readPublicConfig({
        url: "https://knkxdzaglerpytxafmjv.supabase.co",
        anonKey: jwt("anon"),
        serviceRole: jwt("service_role"),
      }),
    ).toBeNull();
    expect(
      readPublicConfig({
        url: "https://knkxdzaglerpytxafmjv.supabase.co",
        anonKey: jwt("service_role"),
      }),
    ).toBeNull();
  });
});
