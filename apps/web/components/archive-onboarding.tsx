import Link from "next/link";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

const stepClass = "border border-line bg-white px-4 py-3 text-sm";

export async function ArchiveOnboarding() {
  const user = await currentUser();
  if (!user) {
    return (
      <aside className="mt-8 max-w-2xl border-l-2 border-gold bg-[#eee8dc] px-5 py-4">
        <p className="font-medium text-navy">Begin a private archive</p>
        <p className="mt-2 text-sm leading-relaxed">Sign in to create one provisional record. An account does not publish a person, open family access, or join research.</p>
        <p className="mt-4 flex flex-wrap gap-3">
          <Link href="/account/sign-in?next=%2Farchive%2Frecord" className="inline-flex min-h-11 items-center bg-navy px-4 text-sm text-ivory">Sign in</Link>
          <Link href="/account/sign-up" className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">Create an account</Link>
        </p>
      </aside>
    );
  }

  const supabase = await createSupabaseServerClient();
  const record = supabase
    ? (await supabase.from("human_records").select("id, display_name").eq("owner_user_id", user.id).maybeSingle()).data
    : null;

  return (
    <aside className="mt-8 max-w-2xl border border-line bg-white px-5 py-5">
      <p className="text-sm tracking-[0.14em] text-gold-deep">Your next step</p>
      <h2 className="mt-2 text-2xl text-navy">{record ? "Continue your private archive" : "Create your provisional record"}</h2>
      <p className="mt-2 text-sm leading-relaxed">
        {record
          ? "Your record stays private. Add only what you choose, then review consent and your rights."
          : "This account does not have a record yet. Create the one record it can hold before adding timeline events or record consent."}
      </p>
      <ol className="mt-4 grid gap-2">
        <li className={stepClass}>1. {record ? "Provisional record created" : "Create the provisional record"}</li>
        <li className={stepClass}>2. Add private timeline events</li>
        <li className={stepClass}>3. Review consent, export, and deletion</li>
      </ol>
      <p className="mt-4 flex flex-wrap gap-3">
        <Link href="/archive/record" className="inline-flex min-h-11 items-center bg-navy px-4 text-sm text-ivory">
          {record ? "Open your record" : "Create your record"}
        </Link>
        {record ? <Link href="/archive/timeline" className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">Open timeline</Link> : null}
        <Link href="/archive/rights" className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">Your rights</Link>
      </p>
    </aside>
  );
}
