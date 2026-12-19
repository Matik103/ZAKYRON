import { SiteFooter } from "@/components/site-footer";
import { currentUser } from "@/lib/supabase/server";

export async function SiteFooterSession() {
  const user = await currentUser();
  return <SiteFooter signedIn={Boolean(user)} />;
}
