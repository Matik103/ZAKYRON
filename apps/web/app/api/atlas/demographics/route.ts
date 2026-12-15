import { NextRequest, NextResponse } from "next/server";
import { publicSupabaseConfig } from "@/lib/supabase/config";

const INDICATORS = [
  { code: "SP.POP.TOTL", key: "population", label: "Population, total", unit: "people" },
  { code: "SP.DYN.CBRT.IN", key: "birthRate", label: "Birth rate, crude", unit: "per 1,000 people" },
  { code: "SP.DYN.CDRT.IN", key: "deathRate", label: "Death rate, crude", unit: "per 1,000 people" },
] as const;

type WorldBankObservation = {
  date?: string;
  value?: number | null;
  country?: { id?: string; value?: string };
  indicator?: { id?: string; value?: string };
  unit?: string;
};

type WorldBankResponse = [
  { page?: number; pages?: number; total?: number; lastupdated?: string; source?: { value?: string } } | null,
  WorldBankObservation[] | null,
];

const headers = {
  "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(request: NextRequest) {
  const iso3 = (request.nextUrl.searchParams.get("country") ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(iso3) || iso3 === "-99") {
    return NextResponse.json({ error: "A valid ISO alpha-3 country code is required." }, { status: 400, headers });
  }

  try {
    const config = await publicSupabaseConfig();
    if (config) {
      const cached = await fetch(`${config.url}/functions/v1/atlas-demographics?country=${encodeURIComponent(iso3)}`, {
        headers: { apikey: config.anonKey },
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }).catch(() => null);
      if (cached?.ok) {
        const payload = await cached.json();
        if (Array.isArray(payload?.series)) return NextResponse.json(payload, { headers });
      }
    }

    // Keep the live World Bank fallback so the Atlas remains usable before the
    // snapshot migration/function has been deployed to the Supabase project.
    const series = await Promise.all(INDICATORS.map(async (indicator) => {
      const url = new URL(`https://api.worldbank.org/v2/country/${iso3}/indicator/${indicator.code}`);
      url.searchParams.set("format", "json");
      url.searchParams.set("per_page", "500");
      url.searchParams.set("date", "1990:2025");
      url.searchParams.set("source", "2");
      const response = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(9000) });
      if (!response.ok) throw new Error("World Bank data request failed");
      const payload = await response.json() as WorldBankResponse;
      if (!Array.isArray(payload) || payload.length < 2 || !Array.isArray(payload[1]) || (payload[0]?.pages ?? 1) > 1) {
        throw new Error("World Bank data request failed");
      }
      const meta = payload[0];
      const observations = (payload[1] ?? [])
        .filter((row) => row.value !== null && row.value !== undefined && /^\d{4}$/.test(row.date ?? ""))
        .map((row) => ({ year: Number(row.date), value: row.value as number }))
        .sort((a, b) => a.year - b.year);
      return {
        key: indicator.key,
        code: indicator.code,
        label: indicator.label,
        unit: indicator.unit,
        source: meta?.source?.value ?? "World Development Indicators",
        lastUpdated: meta?.lastupdated ?? null,
        observations,
      };
    }));

    const hasData = series.some((item) => item.observations.length > 0);
    return NextResponse.json({
      country: iso3,
      provider: "World Bank",
      dataset: "World Development Indicators",
      series,
      retrievedAt: new Date().toISOString(),
      cachedInDatabase: false,
      stale: false,
      note: hasData ? null : "No observations were returned for this country and indicator range.",
    }, { headers });
  } catch {
    return NextResponse.json({ error: "External demographic data is temporarily unavailable." }, { status: 502, headers });
  }
}
