const json = (body: unknown, status = 200) => Response.json(body, {
  status,
  headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
});
function constantTimeEqual(left: string, right: string) {
  const a = new TextEncoder().encode(left), b = new TextEncoder().encode(right);
  if (!a.length || a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) mismatch |= a[i] ^ b[i];
  return mismatch === 0;
}
function hex(bytes: Uint8Array) { return [...bytes].map((value) => value.toString(16).padStart(2, "0")).join(""); }
async function sha256(value: string) { return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)))); }
function randomToken() { const bytes = new Uint8Array(32); crypto.getRandomValues(bytes); return hex(bytes); }

Deno.serve(async (request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) return json({ error: "Legacy service is not configured." }, 503);
  const rest = supabaseUrl.replace(/\/$/, "") + "/rest/v1";
  const headers = { apikey: serviceKey, Authorization: "Bearer " + serviceKey, "Content-Type": "application/json" };

  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const body = await request.json().catch(() => ({}));
  if (body?.action === "redeem") {
    const token = typeof body.token === "string" ? body.token : "";
    if (!/^[0-9a-f]{64}$/.test(token)) return json({ error: "This access link is invalid or has expired." }, 404);
    try {
      const tokenHash = await sha256(token);
      const response = await fetch(rest + "/rpc/resolve_legacy_access", {
        method: "POST", headers, body: JSON.stringify({ p_token_hash: tokenHash }),
      });
      if (!response.ok) return json({ error: "This access link is invalid, expired, or no longer authorized." }, 404);
      const payload = await response.json();
      if (!payload || !Array.isArray(payload.items)) return json({ error: "This access link is invalid, expired, or no longer authorized." }, 404);
      const items = await Promise.all(payload.items.map(async (item: Record<string, unknown>) => {
        const { storage_object_path: objectPath, signing_failed: _ignored, ...safeItem } = item;
        if (typeof objectPath !== "string") return { ...safeItem, url: null };
        const path = objectPath.split("/").map(encodeURIComponent).join("/");
        const sign = await fetch(supabaseUrl.replace(/\/$/, "") + "/storage/v1/object/sign/human-archive-private/" + path, {
          method: "POST", headers, body: JSON.stringify({ expiresIn: 600 }),
        });
        if (!sign.ok) return { ...safeItem, url: null, signing_failed: true };
        const signed = await sign.json();
        return { ...safeItem, url: supabaseUrl.replace(/\/$/, "") + "/storage/v1" + signed.signedURL };
      }));
      if (items.some((item) => "signing_failed" in item && item.signing_failed === true)) {
        return json({ error: "Some entrusted files could not be prepared. The access link has not been consumed; please try again." }, 503);
      }
      const released = items.map((item) => {
        const { storage_object_path: _path, signing_failed: _failed, ...safe } = item as Record<string, unknown>;
        return safe;
      });
      const consumed = await fetch(rest + "/rpc/consume_legacy_access", {
        method: "POST", headers, body: JSON.stringify({ p_token_hash: tokenHash }),
      });
      if (!consumed.ok || await consumed.json() !== true) {
        return json({ error: "This access link has already been used, expired, or been revoked." }, 404);
      }
      return json({ ...payload, items: released });
    } catch {
      return json({ error: "The archive could not open this release. Please contact ZAKYRON." }, 503);
    }
  }
  const expected = Deno.env.get("LEGACY_RELEASE_WORKER_SECRET") ?? "";
  const provided = request.headers.get("x-legacy-worker-secret") ?? "";
  if (!expected || !constantTimeEqual(provided, expected)) return json({ error: "Not authorized." }, 401);
  const resendKey = Deno.env.get("RESEND_API_KEY") ?? "";
  const from = Deno.env.get("LEGACY_FROM_EMAIL") ?? "";
  const appBase = (Deno.env.get("APP_BASE_URL") ?? "https://zakyron.org").replace(/\/$/, "");
  if (!resendKey || !from) return json({ error: "Email delivery is not configured." }, 503);

  try {
    const queued = await fetch(rest + "/rpc/queue_eligible_legacy_releases", { method: "POST", headers, body: "{}" });
    if (!queued.ok) throw new Error("Queue failed");
    const deliveriesResponse = await fetch(rest + "/legacy_release_deliveries?status=in.(queued,failed)&select=id,recipient_id,rule_id,record_id&order=queued_at.asc&limit=50", { headers });
    if (!deliveriesResponse.ok) throw new Error("Could not read delivery queue");
    const deliveries = await deliveriesResponse.json() as Array<{ id: string; recipient_id: string; rule_id: string; record_id: string }>;
    const results: Array<{ id: string; status: string }> = [];

    for (const delivery of deliveries) {
      const [recipientResponse, ruleResponse, recordResponse, consentResponse, preserveResponse] = await Promise.all([
        fetch(rest + "/legacy_recipients?id=eq." + delivery.recipient_id + "&select=full_name,email,status&limit=1", { headers }),
        fetch(rest + "/legacy_release_rules?id=eq." + delivery.rule_id + "&select=title,status,trigger_type,release_at&limit=1", { headers }),
        fetch(rest + "/human_records?id=eq." + delivery.record_id + "&select=life_status&limit=1", { headers }),
        fetch(rest + "/consent_grants?record_id=eq." + delivery.record_id + "&purpose=eq.legacy_remember&select=decision,decided_at&order=decided_at.desc,id.desc&limit=1", { headers }),
        fetch(rest + "/consent_grants?record_id=eq." + delivery.record_id + "&purpose=eq.legacy_preserve&select=decision,decided_at&order=decided_at.desc,id.desc&limit=1", { headers }),
      ]);
      if (!recipientResponse.ok || !ruleResponse.ok || !recordResponse.ok || !consentResponse.ok || !preserveResponse.ok) continue;
      const recipients = await recipientResponse.json(), rules = await ruleResponse.json();
      const records = await recordResponse.json(), consents = await consentResponse.json(), preserves = await preserveResponse.json();
      const recipient = recipients[0], rule = rules[0], record = records[0], consent = consents[0], preserve = preserves[0];
      const conditionMet = Boolean(rule && (
        (rule.trigger_type === "scheduled_date" && Date.parse(rule.release_at) <= Date.now()) ||
        (rule.trigger_type === "verified_death" && record?.life_status === "death_verified") ||
        (rule.trigger_type === "death_after_date" && record?.life_status === "death_verified" && Date.parse(rule.release_at) <= Date.now())
      ));
      if (!recipient || recipient.status !== "active" || !rule || rule.status !== "active" || !conditionMet || consent?.decision !== "granted" || (record?.life_status === "death_verified" && preserve?.decision !== "granted")) {
        await fetch(rest + "/legacy_release_deliveries?id=eq." + delivery.id, { method: "PATCH", headers: { ...headers, Prefer: "return=minimal" }, body: JSON.stringify({ status: "cancelled", last_error: "Recipient or instruction is no longer active." }) });
        results.push({ id: delivery.id, status: "cancelled" });
        continue;
      }
      const token = randomToken(), expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
      const tokenHash = await sha256(token);
      const minted = await fetch(rest + "/rpc/mint_legacy_access_token", {
        method: "POST", headers,
        body: JSON.stringify({ p_delivery_id: delivery.id, p_token_hash: tokenHash, p_expires_at: expiresAt }),
      });
      if (!minted.ok) { results.push({ id: delivery.id, status: "token_error" }); continue; }
      const accessUrl = appBase + "/archive/legacy/access?token=" + token;
      const safeName = String(recipient.full_name).replace(/[<>&"]/g, "");
      const html = '<div style="font-family:Arial,sans-serif;line-height:1.6;color:#17263a;max-width:620px;margin:auto">' +
        '<p style="letter-spacing:.12em;color:#9b762f">ZAKYRON · LEGACY & CONTINUITY</p>' +
        '<h1 style="font-weight:500">A personal archive has been entrusted to you</h1>' +
        '<p>Hello ' + safeName + ',</p><p>You have been designated to receive selected original records under an instruction created by their owner.</p>' +
        '<p>This link is private, can be used once, and expires in 14 days. It provides access only to the items specifically selected for you.</p>' +
        '<p><a href="' + accessUrl + '" style="display:inline-block;background:#122238;color:#fff;padding:14px 22px;text-decoration:none">Open entrusted records</a></p>' +
        '<p>If you were not expecting this message, you may ignore it. This is not a transfer of ownership or a legal estate notice.</p><p>ZAKYRON</p></div>';
      const sent = await fetch("https://api.resend.com/emails", {
        method: "POST", headers: { Authorization: "Bearer " + resendKey, "Content-Type": "application/json", "Idempotency-Key": "zakyron-legacy-" + delivery.id + "-" + tokenHash.slice(0, 16) },
        body: JSON.stringify({ from, to: [recipient.email], subject: "A ZAKYRON archive has been entrusted to you", html }),
      });
      if (!sent.ok) {
        const detail = (await sent.text()).slice(0, 500);
        await fetch(rest + "/legacy_release_deliveries?id=eq." + delivery.id, { method: "PATCH", headers: { ...headers, Prefer: "return=minimal" }, body: JSON.stringify({ status: "failed", last_error: "Email provider rejected the message: " + detail }) });
        results.push({ id: delivery.id, status: "email_failed" });
        continue;
      }
      await fetch(rest + "/legacy_release_deliveries?id=eq." + delivery.id, { method: "PATCH", headers: { ...headers, Prefer: "return=minimal" }, body: JSON.stringify({ status: "sent", sent_at: new Date().toISOString(), last_error: null }) });
      results.push({ id: delivery.id, status: "sent" });
    }
    return json({ queued: true, processed: results.length, results });
  } catch {
    return json({ error: "The release worker could not complete this run." }, 503);
  }
});
