/** Public project address. This is not a credential. It only locates the function that holds credentials. */
export const SUPABASE_FUNCTION_ORIGIN = "https://knkxdzaglerpytxafmjv.supabase.co";

export type PublicSupabaseConfig = {
  url: string;
  anonKey: string;
  privilegedReady: boolean;
  databaseReady: boolean;
};

const FORBIDDEN_FIELDS = ["servicerole", "service_role", "dburl", "databaseurl", "connectionstring", "password"];

function jwtRole(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const json = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as { role?: unknown };
    return typeof json.role === "string" ? json.role : null;
  } catch {
    return null;
  }
}

export function isPublicClientKey(token: string): boolean {
  if (token.startsWith("sb_secret_") || token.startsWith("sb_service_")) return false;
  if (token.startsWith("sb_publishable_")) return true;
  return jwtRole(token) === "anon";
}

/** Accepts the public function payload and refuses anything that carries a privileged credential. */
export function readPublicConfig(value: unknown): PublicSupabaseConfig | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    const normalized = key.toLowerCase();
    if (normalized === "privilegedready" || normalized === "databaseready") continue;
    if (FORBIDDEN_FIELDS.some((name) => normalized.includes(name))) return null;
  }
  if (typeof record.url !== "string" || typeof record.anonKey !== "string") return null;
  if (!record.url.startsWith("https://") || !isPublicClientKey(record.anonKey)) return null;
  return {
    url: record.url.replace(/\/$/, ""),
    anonKey: record.anonKey,
    privilegedReady: record.privilegedReady === true,
    databaseReady: record.databaseReady === true,
  };
}

export async function loadPublicSupabaseConfig(): Promise<PublicSupabaseConfig | null> {
  const response = await fetch(`${SUPABASE_FUNCTION_ORIGIN}/functions/v1/public-config`, {
    method: "GET",
    cache: "no-store",
  });
  if (!response.ok) return null;
  return readPublicConfig(await response.json());
}
