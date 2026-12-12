import { NextRequest, NextResponse } from "next/server";
import { loadPublicSupabaseConfig } from "@/lib/supabase-public";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const ownOrigin = request.nextUrl.origin;
  if (!origin || origin !== ownOrigin) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Please check the form and try again." }, { status: 400 });
  }

  const config = await loadPublicSupabaseConfig().catch(() => null);
  if (!config) {
    return NextResponse.json({ error: "The contact service is temporarily unavailable. Please try again later." }, { status: 503 });
  }

  const response = await fetch(`${config.url}/functions/v1/contact-inquiry`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: config.anonKey,
      Authorization: `Bearer ${config.anonKey}`,
      Origin: ownOrigin,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  }).catch(() => null);

  if (!response) {
    return NextResponse.json({ error: "The contact service is temporarily unavailable. Please try again later." }, { status: 503 });
  }
  const result = await response.json().catch(() => ({}));
  return NextResponse.json(result, { status: response.status });
}
