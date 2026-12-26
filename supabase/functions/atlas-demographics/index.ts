import { countrySearchPlan, rankCountryMatch } from "./country-query.ts";

const INDICATORS = [
  { code: "SP.POP.TOTL", key: "population", label: "Population, total", unit: "people" },
  { code: "SP.DYN.CBRT.IN", key: "birthRate", label: "Birth rate, crude", unit: "per 1,000 people" },
  { code: "SP.DYN.CDRT.IN", key: "deathRate", label: "Death rate, crude", unit: "per 1,000 people" },
] as const;

type Observation = { date?: string; value?: number | null };
type WdiPayload = [{ lastupdated?: string; pages?: number; source?: { value?: string } } | null, Observation[] | null];
type StoredRow = { indicator_code: string; period_year: number; value: number; provider_updated_at: string | null; retrieved_at: string };
type SyncRow = { fetched_at: string; provider_updated_at: string | null; observation_count: number; country_name: string | null };

const json = (body: unknown, status = 200, cache = "public, s-maxage=3600, stale-while-revalidate=86400") => Response.json(body, {
  status,
  headers: { "Cache-Control": cache, "X-Content-Type-Options": "nosniff" },
});

function sameSecret(provided: string, expected: string) {
  const encoder = new TextEncoder();
  const left = encoder.encode(provided);
  const right = encoder.encode(expected);
  if (left.length === 0 || left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left[index] ^ right[index];
  return mismatch === 0;
}

Deno.serve(async (request) => {
  if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
  const url = new URL(request.url);
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) return json({ error: "Demographic snapshot storage is not configured." }, 503);
  const rest = `${supabaseUrl}/rest/v1`;
  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" };

  const sync = (url.searchParams.get("sync") ?? "").trim();
  if (sync) {
    const expected = Deno.env.get("ATLAS_DEMOGRAPHIC_SYNC_KEY") ?? "";
    const provided = request.headers.get("x-atlas-sync-key") ?? "";
    if (sync !== "due" || !sameSecret(provided, expected)) {
      return json({ error: "Sync is not authorized." }, 401, "private, no-store");
    }
    try {
      return await syncDue(rest, headers);
    } catch {
      return json({ error: "Demographic catalog refresh is temporarily unavailable." }, 502, "private, no-store");
    }
  }

  const query = (url.searchParams.get("q") ?? "").trim();
  if (query) return searchCountries(rest, headers, query);

  const country = (url.searchParams.get("country") ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(country) || country === "-99") return json({ error: "A valid ISO alpha-3 country code is required." }, 400);

  const readStored = async () => {
    const response = await fetch(`${rest}/atlas_demographic_observations?country_code=eq.${country}&select=indicator_code,period_year,value,provider_updated_at,retrieved_at&order=period_year.asc`, { headers, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("Could not read demographic snapshots");
    return await response.json() as StoredRow[];
  };

  try {
    const stateResponse = await fetch(`${rest}/atlas_demographic_sync_state?country_code=eq.${country}&select=fetched_at,provider_updated_at,observation_count,country_name&limit=1`, { headers, signal: AbortSignal.timeout(8000) });
    if (!stateResponse.ok) throw new Error("Could not read demographic refresh state");
    const state = (await stateResponse.json()) as SyncRow[];
    const rows = await readStored();
    const fresh = Boolean(state[0] && Date.now() - Date.parse(state[0].fetched_at) < 24 * 60 * 60 * 1000);
    if (rows.length && !fresh) {
      const refresh = refreshCountry(rest, headers, country).catch(() => undefined);
      const runtime = (globalThis as { EdgeRuntime?: { waitUntil: (promise: Promise<unknown>) => void } }).EdgeRuntime;
      if (runtime) runtime.waitUntil(refresh);
    }
    return json(seriesResponse(country, rows, state[0]?.provider_updated_at ?? null, state[0]?.fetched_at ?? null));
  } catch {
    return json({ error: "External demographic data is temporarily unavailable." }, 502);
  }
});

function seriesResponse(country: string, rows: StoredRow[], providerUpdatedAt: string | null, fetchedAt: string | null) {
  const series = INDICATORS.map((indicator) => ({
    key: indicator.key,
    code: indicator.code,
    label: indicator.label,
    unit: indicator.unit,
    source: "World Development Indicators",
    lastUpdated: providerUpdatedAt,
    observations: rows.filter((row) => row.indicator_code === indicator.code).map((row) => ({ year: row.period_year, value: row.value })),
  }));
  const retrievedAt = rows.reduce<string | null>((latest, row) => !latest || row.retrieved_at > latest ? row.retrieved_at : latest, null) ?? fetchedAt;
  return {
    country,
    provider: "World Bank",
    dataset: "World Development Indicators",
    series,
    retrievedAt,
    cachedInDatabase: true,
    stale: false,
    note: series.some((item) => item.observations.length) ? null : "No stored World Bank reference is available for this country.",
  };
}

async function searchCountries(rest: string, headers: Record<string, string>, rawQuery: string) {
  const plan = countrySearchPlan(rawQuery);
  if (!plan) return json({ error: "Enter at least two characters." }, 400);
  const safe = plan.text.replaceAll('"', "");
  const pattern = `"*${safe}*"`;
  const response = await fetch(`${rest}/atlas_demographic_sync_state?or=${encodeURIComponent(`(country_name.ilike.${pattern},country_code.ilike.${pattern})`)}&country_name=not.is.null&select=country_code,country_name,region_name,latitude,longitude&order=country_name.asc&limit=25`, { headers, signal: AbortSignal.timeout(8000) });
  if (!response.ok) return json({ error: "Country search is temporarily unavailable." }, 502);
  const rows = await response.json() as Array<{ country_code: string; country_name: string; region_name: string | null; latitude: number | null; longitude: number | null }>;
  const countries = rows.map((row) => ({
    code: row.country_code,
    name: row.country_name,
    region: row.region_name,
    latitude: row.latitude,
    longitude: row.longitude,
  })).sort((left, right) => rankCountryMatch(plan.text, left) - rankCountryMatch(plan.text, right) || left.name.localeCompare(right.name));
  return json({ countries }, 200, "private, no-store");
}

type CatalogCountry = { code: string; name: string; region: string; latitude: number | null; longitude: number | null };

function coordinate(value: unknown, minimum: number, maximum: number) {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number >= minimum && number <= maximum ? number : null;
}

async function fetchWorldBankCountries() {
  const response = await fetch("https://api.worldbank.org/v2/country?format=json&per_page=400", { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("World Bank country list failed");
  const payload = await response.json() as [{}, Array<Record<string, unknown>> | null];
  if (!Array.isArray(payload) || !Array.isArray(payload[1])) throw new Error("World Bank country list was not a series");
  const countries: CatalogCountry[] = [];
  for (const row of payload[1]) {
    const code = String(row.id ?? "");
    const iso2 = String(row.iso2Code ?? "");
    const region = row.region as { id?: string; value?: string } | undefined;
    if (region?.id === "NA" || !/^[A-Z]{3}$/.test(code) || iso2.length !== 2) continue;
    countries.push({
      code,
      name: String(row.name ?? code),
      region: String(region?.value ?? ""),
      latitude: coordinate(row.latitude, -90, 90),
      longitude: coordinate(row.longitude, -180, 180),
    });
  }
  if (countries.length < 150) throw new Error("World Bank country list was incomplete");
  return countries;
}

async function syncDue(rest: string, headers: Record<string, string>) {
  const catalog = await fetchWorldBankCountries();
  const stateResponse = await fetch(`${rest}/atlas_demographic_sync_state?select=country_code,fetched_at,provider_updated_at,observation_count&limit=500`, { headers, signal: AbortSignal.timeout(8000) });
  if (!stateResponse.ok) throw new Error("Could not read demographic catalog");
  const existing = await stateResponse.json() as Array<{ country_code: string; fetched_at: string; provider_updated_at: string | null; observation_count: number }>;
  const prior = new Map(existing.map((row) => [row.country_code, row]));
  const records = catalog.map((country) => {
    const saved = prior.get(country.code);
    return {
      country_code: country.code,
      country_name: country.name,
      region_name: country.region,
      latitude: country.latitude,
      longitude: country.longitude,
      fetched_at: saved?.fetched_at ?? "1970-01-01T00:00:00.000Z",
      provider_updated_at: saved?.provider_updated_at ?? null,
      observation_count: saved?.observation_count ?? 0,
    };
  });
  const upsert = await fetch(`${rest}/atlas_demographic_sync_state?on_conflict=country_code`, {
    method: "POST",
    headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(records),
    signal: AbortSignal.timeout(15000),
  });
  if (!upsert.ok) throw new Error("Could not save country catalog");
  const due = catalog
    .map((country) => ({ code: country.code, fetchedAt: Date.parse(prior.get(country.code)?.fetched_at ?? "1970-01-01T00:00:00.000Z") }))
    .filter((country) => Date.now() - country.fetchedAt >= 24 * 60 * 60 * 1000)
    .sort((left, right) => left.fetchedAt - right.fetchedAt)
    .slice(0, 3);
  const refreshed: string[] = [];
  const failed: string[] = [];
  for (const country of due) {
    try {
      await refreshCountry(rest, headers, country.code);
      refreshed.push(country.code);
    } catch {
      failed.push(country.code);
    }
  }
  return json({ catalog: catalog.length, refreshed, failed }, 200, "private, no-store");
}

async function refreshCountry(rest: string, headers: Record<string, string>, country: string) {
  const fetched = await Promise.all(INDICATORS.map(async (indicator) => {
    const url = new URL(`https://api.worldbank.org/v2/country/${country}/indicator/${indicator.code}`);
    url.searchParams.set("format", "json");
    url.searchParams.set("per_page", "500");
    url.searchParams.set("date", "1990:2025");
    url.searchParams.set("source", "2");
    const response = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw new Error("World Bank request failed");
    const payload = await response.json() as WdiPayload;
    if (!Array.isArray(payload) || payload.length < 2 || !Array.isArray(payload[1]) || (payload[0]?.pages ?? 1) > 1) {
      throw new Error("World Bank response was not an indicator series");
    }
    const observations = payload[1]
      .filter((item) => item.value !== null && item.value !== undefined && /^\d{4}$/.test(item.date ?? ""))
      .map((item) => ({ year: Number(item.date), value: item.value as number }))
      .filter((item) => item.year >= 1990 && item.year <= 2025);
    return { indicator, updatedAt: payload[0]?.lastupdated ?? null, observations };
  }));
  const retrievedAt = new Date().toISOString();
  const records = fetched.flatMap(({ indicator, updatedAt, observations }) => observations.map((item) => ({
    country_code: country,
    indicator_code: indicator.code,
    period_year: item.year,
    value: item.value,
    provider: "World Bank",
    dataset: "World Development Indicators",
    unit: indicator.unit,
    indicator_label: indicator.label,
    provider_updated_at: updatedAt,
    retrieved_at: retrievedAt,
  })));
  if (records.length) {
    const upsert = await fetch(`${rest}/atlas_demographic_observations?on_conflict=country_code,indicator_code,period_year`, {
      method: "POST", headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(records), signal: AbortSignal.timeout(12000),
    });
    if (!upsert.ok) throw new Error("Could not save demographic observations");
  }
  const latestProviderDate = fetched.map((item) => item.updatedAt).filter((value): value is string => Boolean(value)).sort().at(-1) ?? null;
  const sync = await fetch(`${rest}/atlas_demographic_sync_state?on_conflict=country_code`, {
    method: "POST",
    headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ country_code: country, fetched_at: retrievedAt, provider_updated_at: latestProviderDate, observation_count: records.length }),
    signal: AbortSignal.timeout(8000),
  });
  if (!sync.ok) throw new Error("Could not save demographic refresh state");
}
