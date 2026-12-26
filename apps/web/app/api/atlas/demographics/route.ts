import { NextRequest, NextResponse } from "next/server";
import { publicSupabaseConfig } from "@/lib/supabase/config";

const headers = {
  "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim();
  const iso3 = (request.nextUrl.searchParams.get("country") ?? "").trim().toUpperCase();
  if (!query && (!/^[A-Z]{3}$/.test(iso3) || iso3 === "-99")) {
    return NextResponse.json({ error: "A valid ISO alpha-3 country code is required." }, { status: 400, headers });
  }

  try {
    const config = await publicSupabaseConfig();
    if (!config) {
      return NextResponse.json({ error: "Saved demographic reference is not configured." }, { status: 503, headers });
    }
    const target = new URL(`${config.url}/functions/v1/atlas-demographics`);
    if (query) target.searchParams.set("q", query);
    else target.searchParams.set("country", iso3);
    const cached = await fetch(target, {
      headers: { apikey: config.anonKey },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const payload = await cached.json().catch(() => ({ error: "Saved demographic reference is temporarily unavailable." }));
    return NextResponse.json(payload, {
      status: cached.status,
      headers: query ? { ...headers, "Cache-Control": "private, no-store" } : headers,
    });
  } catch {
    return NextResponse.json({ error: "Saved demographic reference is temporarily unavailable." }, { status: 502, headers });
  }
}
