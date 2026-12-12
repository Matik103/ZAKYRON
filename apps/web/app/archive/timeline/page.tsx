import type { Metadata } from "next";
import { samplePerson } from "@/lib/content";

export const metadata: Metadata = { title: "Life timeline" };

export default function TimelinePage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Life timeline</p>
      <h1 className="mt-3 text-4xl text-navy">Events, with uncertainty kept visible.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">
        Unknown dates stay approximate. This preview does not add an event to a server.
      </p>
      <ol className="mt-10 space-y-0 border-l border-gold">
        {samplePerson.events.map((event) => (
          <li key={event.id} className="py-5 pl-6">
            <p className="font-data text-sm text-gold-deep">{event.when}</p>
            <h2 className="mt-1 text-2xl text-navy">{event.title}</h2>
            <p className="mt-2 leading-relaxed">{event.detail}</p>
            <p className="mt-2 text-sm text-slate">Audience: {event.audience}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
