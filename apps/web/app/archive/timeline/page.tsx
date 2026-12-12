import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Life timeline",
  description: "A life timeline that preserves sequence, context, and uncertainty without inventing exact dates.",
};

export default function TimelinePage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Life timeline</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">A life is not a list of dates. Some of the dates are not even known.</h1>
      <div className="mt-6 max-w-2xl space-y-4 leading-relaxed">
        <p>A timeline is a way to keep the sequence of a life without sanding off the parts that memory cannot date. A birth, a crossing, a marriage, a loss, a piece of work, a return: each can matter whether or not a calendar day survives.</p>
        <p>An event worth keeping has four qualities. What happened, in the person&apos;s own account rather than a template. When it happened, which may be a day, a season, a span of years, or unknown. How it is known: remembered, reported, or documented. And who may see it. The last of these begins as private. Sharing is a separate choice attached to that event, not to the whole life.</p>
        <p>The danger of a timeline is false precision. A system that demands a day will invent one. ZAKYRON&apos;s timeline is meant to refuse that demand, so that an uncertain memory is not laundered into a fact.</p>
      </div>
    </main>
  );
}
