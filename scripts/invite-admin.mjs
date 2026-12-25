#!/usr/bin/env node
// Bootstrap or invite the first administrator.
// Never prints passwords, service-role keys, or invitation links.

function arg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : "";
}

const email = (arg("--email") || process.env.ADMIN_BOOTSTRAP_EMAIL || "").trim().toLowerCase();
const displayName = (arg("--name") || process.env.ADMIN_BOOTSTRAP_NAME || "").trim();
const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const redirectTo = arg("--redirect") || process.env.ADMIN_INVITE_REDIRECT || "http://127.0.0.1:3000/auth/callback?next=/admin/set-password";

if (!email.includes("@") || !url || !serviceKey) {
  console.error("Provide --email and server-side Supabase credentials. Secrets are not printed.");
  process.exit(1);
}

async function adminFetch(path, init = {}) {
  return fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
}

const listed = await adminFetch("/auth/v1/admin/users?page=1&per_page=200");
if (!listed.ok) {
  console.error("The staff bootstrap could not read auth users.");
  process.exit(1);
}
const payload = await listed.json();
let user = (payload.users ?? []).find((item) => item.email?.toLowerCase() === email) ?? null;

if (!user) {
  const invited = await adminFetch("/auth/v1/invite", {
    method: "POST",
    body: JSON.stringify({
      email,
      data: { display_name: displayName || null, staff_invite: true },
      redirect_to: redirectTo,
    }),
  });
  if (!invited.ok) {
    console.error("The first administrator invitation could not be sent.");
    process.exit(1);
  }
  user = await invited.json();
} else {
  const recovered = await fetch(`${url}/auth/v1/recover`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, redirect_to: redirectTo }),
  });
  if (!recovered.ok) {
    console.error("The first administrator recovery message could not be sent.");
    process.exit(1);
  }
}

if (!user?.id) {
  console.error("The first administrator account could not be created.");
  process.exit(1);
}

const metadata = await adminFetch(`/auth/v1/admin/users/${user.id}`, {
  method: "PUT",
  body: JSON.stringify({
    app_metadata: {
      zakyron_moderator: true,
      atlas_reviewer: true,
      zakyron_staff_role: "admin",
    },
  }),
});
if (!metadata.ok) {
  console.error("The first administrator claims could not be stored.");
  process.exit(1);
}

const bootstrapped = await adminFetch("/rest/v1/rpc/bootstrap_staff_admin", {
  method: "POST",
  body: JSON.stringify({
    p_user_id: user.id,
    p_email: email,
    p_display_name: displayName || null,
  }),
});
if (!bootstrapped.ok) {
  console.error("The first administrator staff row could not be stored.");
  process.exit(1);
}

console.log("The first administrator account is recorded. An invitation or recovery message was requested. Links are not printed.");
