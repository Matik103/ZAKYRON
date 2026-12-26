// Authenticated place search. Provider keys stay in Supabase secrets
// and are never returned to the browser or to the Next.js bundle.
// Mapbox searches typed place names. Geoapify is the name-search fallback.
// IPinfo is stored for this project, but it geolocates an IP address and
// cannot suggest a typed birthplace, so it is not used for place search.

const json = (body: unknown, status: number) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });

type PlaceResult = {
  id: string;
  label: string;
  lat: number;
  lon: number;
  resultType: string;
  country: string;
  locality: string;
  provider: "mapbox" | "geoapify";
};

function mapboxResultType(placeType: string | undefined) {
  if (placeType === "country") return "country";
  if (placeType === "region" || placeType === "district") return "region";
  if (placeType === "address" || placeType === "street") return "address";
  return "place";
}

async function searchMapbox(query: string, token: string): Promise<PlaceResult[] | null> {
  const url = new URL(`https://api.mapbox.com/geocoding/v5/mapbox.places-permanent/${encodeURIComponent(query)}.json`);
  url.searchParams.set("autocomplete", "true");
  url.searchParams.set("limit", "5");
  url.searchParams.set("language", "en");
  url.searchParams.set("types", "country,region,district,place,locality,neighborhood,address");
  url.searchParams.set("access_token", token);
  const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!response.ok) return null;
  const payload = await response.json() as {
    features?: Array<{
      id?: string;
      place_name?: string;
      place_type?: string[];
      center?: number[];
      context?: Array<{ id?: string; text?: string }>;
    }>;
  };
  return (payload.features ?? []).flatMap((feature, index) => {
    const lon = feature.center?.[0];
    const lat = feature.center?.[1];
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !feature.place_name) return [];
    const context = feature.context ?? [];
    const country = context.find((item) => item.id?.startsWith("country."))?.text ?? "";
    const locality = context.find((item) => item.id?.startsWith("place.") || item.id?.startsWith("locality."))?.text
      ?? (feature.place_type?.[0] === "place" || feature.place_type?.[0] === "locality" ? feature.place_name.split(",")[0] : "");
    return [{
      id: feature.id ?? String(index),
      label: feature.place_name.slice(0, 240),
      lat: lat as number,
      lon: lon as number,
      resultType: mapboxResultType(feature.place_type?.[0]),
      country,
      locality,
      provider: "mapbox" as const,
    }];
  });
}

async function searchGeoapify(query: string, apiKey: string): Promise<PlaceResult[] | null> {
  const url = new URL("https://api.geoapify.com/v1/geocode/search");
  url.searchParams.set("text", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "5");
  url.searchParams.set("lang", "en");
  url.searchParams.set("apiKey", apiKey);
  const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!response.ok) return null;
  const payload = await response.json() as { results?: Array<{ lat?: number; lon?: number; formatted?: string; result_type?: string; country?: string; city?: string; state?: string }> };
  return (payload.results ?? []).flatMap((item, index) => {
    if (!Number.isFinite(item.lat) || !Number.isFinite(item.lon) || !item.formatted) return [];
    return [{
      id: String(index),
      label: item.formatted.slice(0, 240),
      lat: item.lat as number,
      lon: item.lon as number,
      resultType: item.result_type ?? "place",
      country: item.country ?? "",
      locality: item.city ?? item.state ?? "",
      provider: "geoapify" as const,
    }];
  });
}

Deno.serve(async (request) => {
  if (request.method !== "GET") return json({ results: [], error: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const mapboxToken = Deno.env.get("MAPBOX_ACCESS_TOKEN") ?? "";
  const geoapifyKey = Deno.env.get("GEOAPIFY_API_KEY") ?? "";
  // Read so the stored secret is available to this function. IPinfo cannot
  // search a typed place name, so a configured token does not change results.
  const ipinfoToken = Deno.env.get("IPINFO_TOKEN") ?? "";
  void ipinfoToken;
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
  if (!mapboxToken && !geoapifyKey) {
    return json({ results: [], error: "Place search is not configured yet. You can still save a private place label without coordinates." }, 503);
  }

  try {
    if (mapboxToken) {
      const mapboxResults = await searchMapbox(query, mapboxToken);
      if (mapboxResults && (mapboxResults.length > 0 || !geoapifyKey)) {
        return json({ results: mapboxResults }, 200);
      }
    }
    if (geoapifyKey) {
      const geoapifyResults = await searchGeoapify(query, geoapifyKey);
      if (geoapifyResults) return json({ results: geoapifyResults }, 200);
    }
    return json({ results: [], error: "Place search is temporarily unavailable." }, 502);
  } catch {
    return json({ results: [], error: "Place search timed out. Try a broader place name." }, 504);
  }
});
