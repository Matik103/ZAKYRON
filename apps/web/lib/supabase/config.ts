import type { CookieOptions } from "@supabase/ssr";
import { loadPublicSupabaseConfig, type PublicSupabaseConfig } from "@/lib/supabase-public";

export const authCookieOptions: CookieOptions = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};

let cachedConfig: PublicSupabaseConfig | null = null;

export async function publicSupabaseConfig(): Promise<PublicSupabaseConfig | null> {
  const fromEnvUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const fromEnvKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (fromEnvUrl && fromEnvKey) {
    return { url: fromEnvUrl.replace(/\/$/, ""), anonKey: fromEnvKey, privilegedReady: false, databaseReady: false };
  }
  if (cachedConfig) return cachedConfig;
  const loaded = await loadPublicSupabaseConfig().catch(() => null);
  if (!loaded) return null;
  cachedConfig = loaded;
  return loaded;
}
