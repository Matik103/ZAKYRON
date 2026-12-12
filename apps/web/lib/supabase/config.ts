import type { CookieOptions } from "@supabase/ssr";
import { loadPublicSupabaseConfig, type PublicSupabaseConfig } from "@/lib/supabase-public";

export const authCookieOptions: CookieOptions = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};

let cachedConfig: { value: PublicSupabaseConfig; expires: number } | null = null;

export async function publicSupabaseConfig(): Promise<PublicSupabaseConfig | null> {
  if (cachedConfig && cachedConfig.expires > Date.now()) return cachedConfig.value;
  const fromEnvUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const fromEnvKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (fromEnvUrl && fromEnvKey) {
    const value = { url: fromEnvUrl.replace(/\/$/, ""), anonKey: fromEnvKey, privilegedReady: false, databaseReady: false };
    cachedConfig = { value, expires: Date.now() + 60_000 };
    return value;
  }
  const loaded = await loadPublicSupabaseConfig().catch(() => null);
  if (!loaded) return null;
  cachedConfig = { value: loaded, expires: Date.now() + 60_000 };
  return loaded;
}
