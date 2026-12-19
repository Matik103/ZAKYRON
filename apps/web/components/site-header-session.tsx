import { SiteHeader } from "@/components/site-header";
import { currentUser } from "@/lib/supabase/server";

export async function SiteHeaderSession() {
  const user = await currentUser();
  return <SiteHeader signedIn={Boolean(user)} />;
}
