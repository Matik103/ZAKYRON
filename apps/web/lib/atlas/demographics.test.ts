import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { latestSharedObservation } from "./demographics";

const root = process.cwd();
const route = readFileSync(join(root, "app/api/atlas/demographics/route.ts"), "utf8");
const edge = readFileSync(join(root, "../../supabase/functions/atlas-demographics/index.ts"), "utf8");
const migration = readFileSync(join(root, "../../supabase/migrations/20261215000100_atlas_demographic_snapshots.sql"), "utf8");
const catalog = readFileSync(join(root, "../../supabase/migrations/20261215000200_atlas_demographic_country_catalog.sql"), "utf8");
const refresh = readFileSync(join(root, "../../supabase/migrations/20261215000300_atlas_demographic_refresh_schedule.sql"), "utf8");

describe("demographic year comparison", () => {
  it("uses the latest year present in both series", () => {
    const shared = latestSharedObservation(
      [{ year: 2020, value: 10 }, { year: 2022, value: 12 }],
      [{ year: 2020, value: 8 }, { year: 2021, value: 9 }],
    );
    expect(shared).toEqual({ year: 2020, current: 10, baseline: 8 });
  });

  it("does not invent a comparison when the series do not overlap", () => {
    expect(latestSharedObservation([{ year: 2022, value: 12 }], [{ year: 2019, value: 7 }])).toBeNull();
  });
});

describe("demographic snapshot contract", () => {
  it("accepts only the three World Bank indicators and no caller-selected indicator", () => {
    for (const code of ["SP.POP.TOTL", "SP.DYN.CBRT.IN", "SP.DYN.CDRT.IN"]) {
      expect(edge).toContain(code);
      expect(migration).toContain(code);
    }
    expect(edge).not.toContain('searchParams.get("indicator")');
    expect(route).not.toContain('searchParams.get("indicator")');
    expect(route).not.toContain("api.worldbank.org");
    expect(edge).toContain("api.worldbank.org/v2/country/");
  });

  it("keeps the snapshot tables closed to anon and authenticated clients", () => {
    expect(migration).toContain("enable row level security");
    expect(migration).toContain("revoke all on public.atlas_demographic_observations from public, anon, authenticated");
    expect(migration).toContain("revoke all on public.atlas_demographic_sync_state from public, anon, authenticated");
    expect(migration).toContain("grant all on public.atlas_demographic_observations to service_role");
    expect(migration).not.toContain("grant select");
  });

  it("returns saved observations without waiting on a provider refresh", () => {
    expect(edge).toContain("waitUntil");
    expect(edge).toContain("const rows = await readStored()");
    expect(edge.indexOf("const rows = await readStored()")).toBeLessThan(edge.indexOf("refreshCountry"));
    expect(route).toContain("AbortSignal.timeout(8000)");
    expect(route).not.toContain("AbortSignal.timeout(28000)");
  });

  it("stores country names for public reference search", () => {
    expect(catalog).toContain("country_name");
    expect(edge).toContain("searchCountries");
    expect(route).toContain('searchParams.get("q")');
    expect(route).toContain("private, no-store");
    expect(route).not.toContain('searchParams.get("sync")');
    expect(edge).toContain("countrySearchPlan");
  });

  it("refreshes due countries only for the scheduled sync key", () => {
    expect(edge).toContain("ATLAS_DEMOGRAPHIC_SYNC_KEY");
    expect(edge).toContain('sync !== "due"');
    expect(edge).toContain("fetchWorldBankCountries");
    expect(refresh).toContain("atlas-demographic-refresh");
    expect(refresh).toContain("cron.schedule");
    expect(refresh).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}/);
  });
});
