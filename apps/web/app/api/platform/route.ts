import { connection } from "next/server";
import { loadPublicSupabaseConfig } from "@/lib/supabase-public";

/** Confirms the public client from the Supabase function. Never returns key material. */
export async function GET() {
  await connection();
  const config = await loadPublicSupabaseConfig();
  if (!config) {
    return Response.json({ linked: false, source: "supabase-function" }, { status: 503 });
  }

  let authStatus = 0;
  try {
    const auth = await fetch(`${config.url}/auth/v1/health`, {
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`,
      },
      cache: "no-store",
    });
    authStatus = auth.status;
  } catch {
    authStatus = 0;
  }

  return Response.json({
    linked: authStatus === 200 && config.databaseReady,
    source: "supabase-function",
    authStatus,
    databaseReady: config.databaseReady,
    privilegedReady: config.privilegedReady,
  });
}
