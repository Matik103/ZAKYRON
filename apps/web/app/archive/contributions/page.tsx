import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PerspectiveComposer } from "@/components/perspective-composer";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "My Contributions",
  description: "Create and manage private contributions or submit a perspective for public review.",
};

export default function ContributionsPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Your account</p>
      <h1 className="mt-3 text-4xl text-navy">My Contributions</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Preserve a thought, experience, question or idea. Contributions remain private unless you explicitly submit them for public review.</p>
      <Suspense fallback={<p className="mt-8 text-sm text-slate">Loading your contributions…</p>}>
        <ContributionsSession />
      </Suspense>
    </main>
  );
}

async function ContributionsSession() {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return <p className="mt-8 text-sm text-slate">Your contributions could not be loaded. Please try again shortly.</p>;
  }
  const { data, error } = await supabase
    .from("own_perspective_contributions")
    .select("id,contribution_type,title,topic,visibility,moderation_status,updated_at")
    .order("updated_at", { ascending: false });
  return (
    <>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/perspectives" className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">Explore Human Perspectives</Link>
        <Link href="/archive/contributions/proposal" className="inline-flex min-h-11 items-center bg-navy px-4 text-sm text-ivory">Develop a proposal</Link>
      </div>
      <section className="mt-10">
        <h2 className="text-2xl text-navy">Your contributions</h2>
        {error ? <p className="mt-4 text-sm text-slate">Your contributions could not be loaded. Please try again shortly.</p> : null}
        {!error && data?.length ? (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {data.map((item) => (
              <li key={item.id} className="py-4">
                <p className="text-xs uppercase tracking-wider text-gold-deep">{item.contribution_type} · {item.topic}</p>
                <h3 className="mt-1 text-lg text-navy"><Link href={item.contribution_type === "proposal" ? `/archive/contributions/proposal/${item.id}` : `/archive/contributions/${item.id}/edit`} className="underline decoration-gold underline-offset-4">{item.title}</Link></h3>
                <p className="mt-2"><Link href={item.contribution_type === "proposal" ? `/archive/contributions/proposal/${item.id}` : `/archive/contributions/${item.id}/edit`} className="text-xs text-navy underline">{item.contribution_type === "proposal" ? "Manage proposal" : "Manage contribution"}</Link></p>
                <p className="mt-1 text-xs text-slate">{item.visibility === "private" ? "Only me" : "Public submission"} · {item.moderation_status.replace("_", " ")}</p>
              </li>
            ))}
          </ul>
        ) : null}
        {!error && !data?.length ? <p className="mt-4 text-sm text-slate">You have not created any contributions yet.</p> : null}
      </section>
      <PerspectiveComposer />
    </>
  );
}
