const INDICATORS = [
  { code: "SP.POP.TOTL", key: "population", label: "Population, total", unit: "people" },
  { code: "SP.DYN.CBRT.IN", key: "birthRate", label: "Birth rate, crude", unit: "per 1,000 people" },
  { code: "SP.DYN.CDRT.IN", key: "deathRate", label: "Death rate, crude", unit: "per 1,000 people" },
] as const;

type Observation = { date?: string; value?: number | null };
type WdiPayload = [{ lastupdated?: string; source?: { value?: string } } | null, Observation[] | null];
type StoredRow = { indicator_code: string; period_year: number; value: number; provider_updated_at: string | null; retrieved_at: string };

const json = (body: unknown, status = 200) => Response.json(body, {
  status,
  headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400", "X-Content-Type-Options": "nosniff" },
});

Deno.serve(async (request) => {
  if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
  const country = (new URL(request.url).searchParams.get("country") ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(country) || country === "-99") return json({ error: "A valid ISO alpha-3 country code is required." }, 400);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) return json({ error: "Demographic snapshot storage is not configured." }, 503);
  const rest = `${supabaseUrl}/rest/v1`;
  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" };
  const readStored = async () => {
    const response = await fetch(`${rest}/atlas_demographic_observations?country_code=eq.${country}&select=indicator_code,period_year,value,provider_updated_at,retrieved_at&order=period_year.asc`, { headers, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("Could not read demographic snapshots");
    return await response.json() as StoredRow[];
  };
  try {
    const stateResponse = await fetch(`${rest}/atlas_demographic_sync_state?country_code=eq.${country}&select=fetched_at,provider_updated_at,observation_count&limit=1`, { headers, signal: AbortSignal.timeout(8000) });
    if (!stateResponse.ok) throw new Error("Could not read demographic refresh state");
    const state = (await stateResponse.json()) as Array<{ fetched_at: string; provider_updated_at: string | null; observation_count: number }>;
    const fresh = state[0] && Date.now() - Date.parse(state[0].fetched_at) < 24 * 60 * 60 * 1000;
    let rows = fresh ? await readStored() : null;

    if (!fresh) {
      try {
        const fetched = await Promise.all(INDICATORS.map(async (indicator) => {
          const url = new URL(`https://api.worldbank.org/v2/country/${country}/indicator/${indicator.code}`);
          url.searchParams.set("format", "json");
          url.searchParams.set("per_page", "100");
          url.searchParams.set("date", "1990:2025");
          url.searchParams.set("source", "2");
          const response = await fetch(url, { signal: AbortSignal.timeout(9000) });
          if (!response.ok) throw new Error("World Bank request failed");
          const payload = await response.json() as WdiPayload;
          const observations = (payload[1] ?? [])
            .filter((item) => item.value !== null && item.value !== undefined && /^\\d{4}$/.test(item.date ?? ""))
            .map((item) => ({ year: Number(item.date), value: item.value as number }));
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
        rows = await readStored();
      } catch (error) {
        rows = await readStored().catch(() => null);
        if (!rows?.length) throw error;
      }
    }

    const series = INDICATORS.map((indicator) => {
      const observations = (rows ?? []).filter((row) => row.indicator_code === indicator.code).map((row) => ({ year: row.period_year, value: row.value }));
      return {
        key: indicator.key,
        code: indicator.code,
        label: indicator.label,
        unit: indicator.unit,
        source: "World Development Indicators",
        lastUpdated: state[0]?.provider_updated_at ?? null,
        observations,
      };
    });
    const retrievedAt = rows?.reduce<string | null>((latest, row) => !latest || row.retrieved_at > latest ? row.retrieved_at : latest, null) ?? state[0]?.fetched_at ?? null;
    return json({
      country,
      provider: "World Bank",
      dataset: "World Development Indicators",
      series,
      retrievedAt,
      cachedInDatabase: true,
      stale: !fresh && Boolean(rows?.length) && Boolean(state[0]),
      note: series.some((item) => item.observations.length) ? null : "No observations were returned for this country and indicator range.",
    });
  } catch {
    return json({ error: "External demographic data is temporarily unavailable." }, 502);
  }
});
