"use client";

import { useState } from "react";
import type { RegionSample } from "@/lib/content";
import { Provenance } from "@/components/provenance";

export function AtlasExplorer({ regions }: { regions: RegionSample[] }) {
  const [selectedId, setSelectedId] = useState(regions[0]?.id ?? "");
  const selected = regions.find((region) => region.id === selectedId) ?? regions[0];

  if (!selected) {
    return <p>No illustrative region is available.</p>;
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <div
          className="relative min-h-64 overflow-hidden bg-navy"
          aria-hidden="true"
        >
          <div className="absolute inset-0 opacity-80">
            {Array.from({ length: 48 }, (_, index) => (
              <span
                key={index}
                className="absolute size-1 rounded-full bg-gold"
                style={{
                  left: `${(index * 17) % 92 + 4}%`,
                  top: `${(index * 29) % 84 + 8}%`,
                  opacity: 0.35 + (index % 5) * 0.12,
                }}
              />
            ))}
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate">
          These marks are a texture, not people and not a map. A public light in the finished atlas would represent an aggregate pattern only.
        </p>
      </div>
      <div>
        <ul className="border-t border-line" aria-label="Illustrative regions">
          {regions.map((region) => {
            const current = region.id === selected.id;
            return (
              <li key={region.id} className="border-b border-line">
                <button
                  type="button"
                  className="flex min-h-11 w-full items-center justify-between py-3 text-left"
                  aria-pressed={current}
                  onClick={() => setSelectedId(region.id)}
                >
                  <span className="text-navy">{region.name}</span>
                  <span className="text-sm text-teal">{current ? "Selected" : "Show"}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <h2 className="mt-8 text-3xl text-navy">{selected.name}</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          <Figure label="Living population" value={selected.living} />
          <Figure label="Births" value={selected.births} />
          <Figure label="Deaths" value={selected.deaths} />
        </dl>
        <div className="mt-8">
          <Provenance />
        </div>
      </div>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-slate">{label}</dt>
      <dd className="font-data mt-1 text-2xl text-navy">{value}</dd>
    </div>
  );
}
