import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/supabase/server";


export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ results: [], error: "Sign in to search for private archive locations." }, { status: 401 });
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (query.length < 3 || query.length > 120) {
    return NextResponse.json({ results: [], error: "Enter a place name with 3–120 characters." }, { status: 400 });
  }
  const key = process.env.GEOAPIFY_API_KEY;
  if (!key) {
    return NextResponse.json({ results: [], error: "Place search is not configured yet. You can still save a private place label without coordinates." }, { status: 503 });
  }
  const url = new URL("https://api.geoapify.com/v1/geocode/search");
  url.searchParams.set("text", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "5");
  url.searchParams.set("lang", "en");
  url.searchParams.set("apiKey", key);
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(7000) });
    if (!response.ok) return NextResponse.json({ results: [], error: "Place search is temporarily unavailable." }, { status: 502 });
    const payload = await response.json() as { results?: Array<{ lat?: number; lon?: number; formatted?: string; result_type?: string; country?: string; city?: string; state?: string }> };
    const results = (payload.results ?? []).flatMap((item, index) => {
      if (!Number.isFinite(item.lat) || !Number.isFinite(item.lon) || !item.formatted) return [];
      return [{
        id: String(index),
        label: item.formatted.slice(0, 240),
        lat: item.lat as number,
        lon: item.lon as number,
        resultType: item.result_type ?? "place",
        country: item.country ?? "",
        locality: item.city ?? item.state ?? "",
      }];
    });
    return NextResponse.json({ results }, { headers: { "Cache-Control": "private, max-age=60", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return NextResponse.json({ results: [], error: "Place search timed out. Try a broader place name." }, { status: 504 });
  }
}
