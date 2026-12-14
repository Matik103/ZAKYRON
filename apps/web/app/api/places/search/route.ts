import { NextRequest, NextResponse } from "next/server";
import { publicSupabaseConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ results: [], error: "Sign in to search for private archive locations." }, { status: 401, headers: privateHeaders });
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (query.length < 3 || query.length > 120) {
    return NextResponse.json({ results: [], error: "Enter a place name with 3–120 characters." }, { status: 400, headers: privateHeaders });
  }

  const config = await publicSupabaseConfig();
  const supabase = await createSupabaseServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  if (!config || !session?.access_token) {
    return NextResponse.json({ results: [], error: "Place search is not configured yet. You can still save a private place label without coordinates." }, { status: 503, headers: privateHeaders });
  }

  try {
    const response = await fetch(`${config.url}/functions/v1/place-search?q=${encodeURIComponent(query)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: config.anonKey,
      },
    });
    const payload = await response.json().catch(() => ({ results: [], error: "Place search is temporarily unavailable." }));
    return NextResponse.json(payload, { status: response.status, headers: privateHeaders });
  } catch {
    return NextResponse.json({ results: [], error: "Place search timed out. Try a broader place name." }, { status: 504, headers: privateHeaders });
  }
}
