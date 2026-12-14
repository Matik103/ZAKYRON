import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { publicSupabaseConfig } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await publicSupabaseConfig();
  if (!config) return NextResponse.json({ aggregates: [], lastUpdated: null, error: "Atlas data is not configured." }, { status: 503 });
  const supabase = createClient(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await supabase
    .from("public_atlas_aggregates")
    .select("id, cell_id, event_type, period_year, event_count, center_lat, center_lon, source_label, methodology, published_at")
    .order("period_year", { ascending: false })
    .limit(1000);
  if (error) {
    return NextResponse.json({ aggregates: [], lastUpdated: null, error: "Atlas aggregate data is not available." }, { status: 503 });
  }
  const aggregates = data ?? [];
  const lastUpdated = aggregates.reduce<string | null>((latest, row) => !latest || row.published_at > latest ? row.published_at : latest, null);
  return NextResponse.json({ aggregates, lastUpdated }, {
    headers: { "Cache-Control": "no-store, max-age=0", "X-Content-Type-Options": "nosniff" },
  });
}
