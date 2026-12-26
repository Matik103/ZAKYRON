import { NextResponse } from "next/server";
import { staffLandingPath } from "@/lib/admin/nav";
import { authNextPath, destinationForSession } from "@/lib/auth/destination";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function tokenValue(value: unknown, minimum: number) {
  return typeof value === "string" && value.length >= minimum && value.length <= 16384 ? value : null;
}

function staffHomeFromRpc(data: unknown) {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object" || !("status" in row)) return null;
  const status = (row as { status?: string }).status;
  if (status === "invited" || status === "active" || status === "disabled") {
    return staffLandingPath({ status });
  }
  return null;
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "expired" }, { status: 400 });
  }

  const accessToken = tokenValue(body.access_token, 20);
  const refreshToken = tokenValue(body.refresh_token, 8);
  if (!accessToken || !refreshToken) return NextResponse.json({ error: "expired" }, { status: 400 });

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  let { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) {
    ({ error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    }));
  }
  if (error) {
    const timedOut = /timeout|timed out|fetch failed|network/i.test(`${error.message} ${error.name ?? ""}`);
    return NextResponse.json({ error: timedOut ? "unavailable" : "expired" }, { status: timedOut ? 503 : 401 });
  }

  const recovery = body.type === "recovery" || body.type === "invite" || body.type === "magiclink";
  const requested = authNextPath(typeof body.next === "string" ? body.next : recovery ? "/account/update-password" : null);
  const staffResult = await supabase.rpc("current_staff_account");
  const redirectTo = destinationForSession(requested, recovery, staffResult.error ? null : staffHomeFromRpc(staffResult.data));
  return NextResponse.json({ redirect: redirectTo }, { headers: { "Cache-Control": "no-store" } });
}
