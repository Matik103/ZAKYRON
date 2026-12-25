// Invite-only staff provisioning. The service role stays in the function environment.
// The caller must be an active administrator. Invitation links are never returned.

const json = (body: unknown, status: number) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = new Set(["admin", "moderator", "atlas_reviewer"]);

function allowedRedirect(value: string): boolean {
  try {
    const url = new URL(value);
    const local = url.hostname === "127.0.0.1" || url.hostname === "localhost" || url.hostname === "admin.localhost" || url.hostname === "admin.127.0.0.1";
    const production = url.hostname === "admin.zakyron.org" || url.hostname === "zakyron.org" || url.hostname === "www.zakyron.org";
    if (!(local || production)) return false;
    if (local && url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (production && url.protocol !== "https:") return false;
    return url.pathname === "/auth/callback";
  } catch {
    return false;
  }
}

function claimsFor(role: string) {
  return {
    zakyron_moderator: role === "admin" || role === "moderator",
    atlas_reviewer: role === "admin" || role === "atlas_reviewer",
    zakyron_staff_role: role,
  };
}

async function adminFetch(url: string, key: string, path: string, init: RequestInit = {}) {
  return fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const supabaseUrl = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/$/, "");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const authorization = request.headers.get("Authorization") ?? "";
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Staff invitation is not configured." }, 503);
  if (!authorization.toLowerCase().startsWith("bearer ")) return json({ error: "Administrator sign-in is required." }, 401);

  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { Authorization: authorization, apikey: anonKey },
  });
  if (!userResponse.ok) return json({ error: "Administrator sign-in is required." }, 401);
  const caller = await userResponse.json() as { id?: string };
  if (!caller.id) return json({ error: "Administrator sign-in is required." }, 401);

  const staffResponse = await adminFetch(
    supabaseUrl,
    serviceKey,
    `/rest/v1/staff_accounts?user_id=eq.${caller.id}&select=role,status`,
  );
  if (!staffResponse.ok) return json({ error: "Staff invitation is unavailable." }, 503);
  const staffRows = await staffResponse.json() as { role?: string; status?: string }[];
  const callerStaff = staffRows[0];
  if (!callerStaff || callerStaff.role !== "admin" || callerStaff.status !== "active") {
    return json({ error: "Administrator permission is required." }, 403);
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const displayName = typeof body.displayName === "string" ? body.displayName.trim().slice(0, 80) : "";
  const role = typeof body.role === "string" ? body.role : "";
  const redirectTo = typeof body.redirectTo === "string" ? body.redirectTo : "";
  if (!EMAIL.test(email) || email.length > 254 || !ROLES.has(role) || !allowedRedirect(redirectTo)) {
    return json({ error: "Enter a valid staff invitation." }, 400);
  }

  const existingResponse = await adminFetch(supabaseUrl, serviceKey, `/auth/v1/admin/users?email=${encodeURIComponent(email)}`);
  const existingPayload = existingResponse.ok ? await existingResponse.json() as { users?: { id: string; email?: string }[] } : { users: [] };
  let userId = existingPayload.users?.find((user) => user.email?.toLowerCase() === email)?.id ?? null;

  if (!userId) {
    const invited = await adminFetch(supabaseUrl, serviceKey, "/auth/v1/invite", {
      method: "POST",
      body: JSON.stringify({
        email,
        data: { display_name: displayName || null, staff_invite: true },
        redirect_to: redirectTo,
      }),
    });
    if (!invited.ok) return json({ error: "The invitation could not be sent." }, 503);
    const invitedUser = await invited.json() as { id?: string };
    userId = invitedUser.id ?? null;
  } else {
    const recovered = await fetch(`${supabaseUrl}/auth/v1/recover`, {
      method: "POST",
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email, redirect_to: redirectTo }),
    });
    if (!recovered.ok) return json({ error: "The invitation could not be sent." }, 503);
  }

  if (!userId) return json({ error: "The staff account could not be created." }, 503);

  const metadata = await adminFetch(supabaseUrl, serviceKey, `/auth/v1/admin/users/${userId}`, {
    method: "PUT",
    body: JSON.stringify({ app_metadata: claimsFor(role) }),
  });
  if (!metadata.ok) return json({ error: "The staff account could not be prepared." }, 503);

  const upsert = await adminFetch(supabaseUrl, serviceKey, "/rest/v1/staff_accounts", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      user_id: userId,
      email,
      display_name: displayName || null,
      role,
      status: "invited",
      invited_by: caller.id,
      invited_at: new Date().toISOString(),
      activated_at: null,
      disabled_at: null,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!upsert.ok) return json({ error: "The staff account could not be stored." }, 503);

  await adminFetch(supabaseUrl, serviceKey, "/rest/v1/staff_audit_events", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      actor_user_id: caller.id,
      subject_user_id: userId,
      action: "invited",
      detail: "Staff invitation sent",
    }),
  });

  return json({ invited: true }, 200);
});
