import { NextResponse } from "next/server";
import { publicSupabaseConfig } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await publicSupabaseConfig();
  if (!config) return NextResponse.json({ error: "Atlas realtime is not configured." }, { status: 503 });
  return NextResponse.json(
    { url: config.url, anonKey: config.anonKey },
    { headers: { "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } },
  );
}
