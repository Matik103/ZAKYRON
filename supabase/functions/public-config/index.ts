// Returns only the public project URL and the anon client key.
// Service role, database URL, and other secrets stay in the function environment.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

function jwtRole(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const padded = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(padded)) as { role?: unknown };
    return typeof json.role === "string" ? json.role : null;
  } catch {
    return null;
  }
}

function isPublicClientKey(token: string): boolean {
  if (token.startsWith("sb_secret_") || token.startsWith("sb_service_")) return false;
  if (token.startsWith("sb_publishable_")) return true;
  return jwtRole(token) === "anon";
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }
  if (request.method !== "GET") {
    return new Response(JSON.stringify({ error: "method" }), {
      status: 405,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const privilegedReady = serviceKey.length > 0;
  let databaseReady = false;
  if (privilegedReady && url) {
    try {
      const rest = await fetch(`${url}/rest/v1/`, {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      });
      databaseReady = rest.ok;
    } catch {
      databaseReady = false;
    }
  }

  if (!url || !isPublicClientKey(anonKey)) {
    return new Response(JSON.stringify({ error: "public config unavailable" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ url, anonKey, privilegedReady, databaseReady }), {
    headers: {
      ...cors,
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=300",
    },
  });
});
