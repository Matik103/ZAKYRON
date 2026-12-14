// Authenticated place search. The Geoapify key stays in Supabase secrets
// and is never returned to the browser or to the Next.js bundle.

const json = (body: unknown, status: number) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });

Deno.serve(async (request) => {
  if (request.method !== "GET") return json({ results: [], error: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const geoapifyKey = Deno.env.get("GEOAPIFY_API_KEY") ?? "";
  const authorization = request.headers.get("Authorization") ?? "";
  if (!authorization.toLowerCase().startsWith("bearer ")) {
    return json({ results: [], error: "Sign in to search for private archive locations." }, 401);
  }

  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { Authorization: authorization, apikey: anonKey },
  });
  if (!userResponse.ok) {
    return json({ results: [], error: "Sign in to search for private archive locations." }, 401);
  }

  const query = (new URL(request.url).searchParams.get("q") ?? "").trim();
  if (query.length < 3 || query.length > 120) {
    return json({ results: [], error: "Enter a place name with 3–120 characters." }, 400);
  }
  if (!geoapifyKey) {
    return json({ results: [], error: "Place search is not configured yet. You can still save a private place label without coordinates." }, 503);
  }

  const url = new URL("https://api.geoapify.com/v1/geocode/search");
  url.searchParams.set("text", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "5");
  url.searchParams.set("lang", "en");
  url.searchParams.set("apiKey", geoapifyKey);

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!response.ok) return json({ results: [], error: "Place search is temporarily unavailable." }, 502);
    const payload = await response.json() as { results?: Array<{ lat?: number; lon?: number; formatted?: string; result_type?: string; country?: string; city?: string; state?: string }> };
    const results = (payload.results ?? []).flatMap((item, index) => {
      if (!Number.isFinite(item.lat) || !Number.isFinite(item.lon) || !item.formatted) return [];
      return [{
        id: String(index),
        label: item.formatted.slice(0, 240),
        lat: item.lat,
        lon: item.lon,
        resultType: item.result_type ?? "place",
        country: item.country ?? "",
        locality: item.city ?? item.state ?? "",
      }];
    });
    return json({ results }, 200);
  } catch {
    return json({ results: [], error: "Place search timed out. Try a broader place name." }, 504);
  }
});
