import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sameSecret(provided: string, expected: string) {
  const a = new TextEncoder().encode(provided), b = new TextEncoder().encode(expected);
  if (!a.length || a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) mismatch |= a[i] ^ b[i];
  return mismatch === 0;
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET ?? "";
  const authorization = request.headers.get("authorization") ?? "";
  if (!cronSecret || !sameSecret(authorization, "Bearer " + cronSecret)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  const workerUrl = process.env.LEGACY_RELEASE_WORKER_URL ?? "";
  const workerSecret = process.env.LEGACY_RELEASE_WORKER_SECRET ?? "";
  if (!workerUrl || !workerSecret) {
    return NextResponse.json({ error: "Legacy release automation is not configured." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const response = await fetch(workerUrl, {
      method: "POST",
      headers: { "x-legacy-worker-secret": workerSecret, "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    const body = await response.json().catch(() => ({}));
    return NextResponse.json(body, { status: response.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Legacy release worker is temporarily unavailable." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
