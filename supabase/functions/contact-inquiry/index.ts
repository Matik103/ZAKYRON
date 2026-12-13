const allowedTypes = new Set(["general", "research", "institutional", "archive", "governance", "media"]);
const responseJson = (body: unknown, status: number) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const clean = (value: unknown, max: number) =>
  typeof value === "string"
    ? value.trim().replace(/[\u0000-\u001F\u007F]/g, "").slice(0, max)
    : "";

async function hmac(value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const productionOrigins = ["https://zakyron.org", "https://www.zakyron.org", "https://zakyron.vercel.app"];

Deno.serve(async (request) => {
  const origin = request.headers.get("origin") ?? "";
  const configured = (Deno.env.get("CONTACT_ALLOWED_ORIGINS") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const allowed = new Set([...productionOrigins, ...configured]);
  if (!allowed.has(origin)) return responseJson({ error: "This contact channel is not configured for this website." }, 403);
  if (request.method !== "POST") return responseJson({ error: "Method not allowed." }, 405);
  if (Number(request.headers.get("content-length") ?? "0") > 12000) return responseJson({ error: "Message is too large." }, 413);

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return responseJson({ error: "Invalid request." }, 400); }
  if (clean(body.website, 200)) return responseJson({ received: true }, 200);

  const full_name = clean(body.fullName, 120);
  const email = clean(body.email, 254).toLowerCase();
  const organisation = clean(body.organisation, 160);
  const inquiry_type = clean(body.inquiryType, 32);
  const message = clean(body.message, 5000);
  if (full_name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !allowedTypes.has(inquiry_type) || message.length < 20) {
    return responseJson({ error: "Please complete the required fields with valid information." }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const secret = Deno.env.get("CONTACT_RATE_LIMIT_SECRET");
  if (!url || !key || !secret) return responseJson({ error: "Contact service is not configured." }, 503);

  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const bucket = await hmac(ip, secret);
  const base = url.replace(/\/$/, "");
  const rpc = await fetch(`${base}/rest/v1/rpc/consume_contact_rate_limit`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_bucket_hash: bucket, p_limit: 5, p_window_seconds: 3600 }),
  });
  if (!rpc.ok) return responseJson({ error: "Contact service is temporarily unavailable." }, 503);
  if (await rpc.json() !== true) return responseJson({ error: "Too many messages. Please try again later." }, 429);

  const saved = await fetch(`${base}/rest/v1/contact_inquiries`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ full_name, email, organisation: organisation || null, inquiry_type, message }),
  });
  if (!saved.ok) return responseJson({ error: "We could not save your inquiry. Please try again later." }, 503);
  await notifyInquiry({ full_name, email, organisation, inquiry_type, message });
  return responseJson({ received: true }, 201);
});

const inquiryLabels: Record<string, string> = {
  general: "General correspondence",
  research: "Research and scientific collaboration",
  institutional: "Institutional partnership",
  archive: "Human archive and community history",
  governance: "Governance, ethics, and stewardship",
  media: "Media and speaking",
};

async function notifyInquiry(inquiry: {
  full_name: string;
  email: string;
  organisation: string;
  inquiry_type: string;
  message: string;
}) {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) {
    console.error("Contact notification skipped because the mail key is not configured.");
    return;
  }
  const from = Deno.env.get("RESEND_FROM") ?? "ZAKYRON <notifications@zakyron.org>";
  const topic = inquiryLabels[inquiry.inquiry_type] ?? inquiry.inquiry_type;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: ["contact@zakyron.org"],
      reply_to: inquiry.email,
      subject: `New inquiry: ${topic}`,
      text: [
        `Name: ${inquiry.full_name}`,
        `Email: ${inquiry.email}`,
        `Organisation: ${inquiry.organisation || "Not provided"}`,
        `Topic: ${topic}`,
        "",
        inquiry.message,
      ].join("\n"),
    }),
  }).catch(() => null);
  if (!response?.ok) console.error("Contact notification could not be sent.", response?.status ?? "network");
}
