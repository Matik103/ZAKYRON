import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Human Perspectives",
  description: "A public space for considered human experiences, questions, ideas and proposals.",
};

export default function PerspectivesPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">A shared human conversation</p>
      <h1 className="mt-3 max-w-4xl text-4xl text-navy md:text-5xl">Human Perspectives</h1>
      <p className="mt-6 max-w-3xl text-lg leading-relaxed">A place to share experiences, ask meaningful questions and develop ideas about the world we share. Different perspectives belong here. Every public contribution is reviewed.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/archive/contributions" className="inline-flex min-h-12 items-center bg-navy px-5 text-sm text-ivory">Share a perspective</Link>
        <Link href="/archive/contributions" className="inline-flex min-h-12 items-center border border-navy px-5 text-sm text-navy">My Contributions</Link>\n        <Link href="/perspectives/proposals" className="inline-flex min-h-12 items-center border border-navy px-5 text-sm text-navy">Explore proposals</Link>
      </div>
      <Suspense fallback={<p className="mt-10 text-sm text-slate">Loading published perspectives…</p>}>
        <PublishedPerspectives />
      </Suspense>
    </main>
  );
}

async function PublishedPerspectives() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return (
      <section className="mt-16">
        <h2 className="text-2xl text-navy">Recently published</h2>
        <FeedNotice title="Published perspectives are unavailable." body="The conversation service could not be reached. Please try again shortly." />
      </section>
    );
  }
  const { data, error } = await supabase
    .from("perspective_contributions")
    .select("id,contribution_type,title,body,topic,public_display_name,published_at")
    .eq("visibility", "public")
    .eq("moderation_status", "published")
    .order("published_at", { ascending: false })
    .limit(30);
  if (error) {
    return (
      <section className="mt-16">
        <h2 className="text-2xl text-navy">Recently published</h2>
        <FeedNotice title="Published perspectives could not be loaded." body="Please try again shortly. Private drafts remain in your account and are not shown here." />
      </section>
    );
  }
  return (
    <section className="mt-16">
      <h2 className="text-2xl text-navy">Recently published</h2>
      {data?.length ? (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {data.map((item) => (
            <article key={item.id} className="border border-line bg-white p-6">
              <p className="text-xs uppercase tracking-wider text-gold-deep">{item.contribution_type} · {item.topic}</p>
              <h3 className="mt-3 text-xl text-navy"><Link href={`/perspectives/${item.id}`}>{item.title}</Link></h3>
              <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed">{item.body}</p>
              <p className="mt-5 text-xs text-slate">Shared by {item.public_display_name || "A ZAKYRON contributor"}</p>
            </article>
          ))}
        </div>
      ) : (
        <FeedNotice title="The conversation is beginning." body="No contributions have been approved for publication yet. Prepare one in your account and submit it for review." />
      )}
    </section>
  );
}

function FeedNotice({ title, body }: { title: string; body: string }) {
  return (
    <div className="mt-6 border border-line p-8">
      <p className="text-navy">{title}</p>
      <p className="mt-2 text-sm text-slate">{body}</p>
    </div>
  );
}
