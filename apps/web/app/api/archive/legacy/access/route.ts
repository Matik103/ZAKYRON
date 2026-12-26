import { NextResponse } from "next/server";
import { publicSupabaseConfig } from "@/lib/supabase/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  if (!/^[0-9a-f]{64}$/.test(token)) {
    return NextResponse.json({ error: "This access link is invalid or expired." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const config = await publicSupabaseConfig();
  if (!config) return NextResponse.json({ error: "Archive access is temporarily unavailable." }, { status: 503 });
  try {
    const response = await fetch(config.url + "/functions/v1/legacy-continuity", {
      method: "POST",
      headers: { apikey: config.anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "redeem", token }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const result = await response.json().catch(() => ({ error: "Archive access is temporarily unavailable." }));
    return NextResponse.json(result, { status: response.status, headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Archive access is temporarily unavailable. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
