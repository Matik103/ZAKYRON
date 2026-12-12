"use client";

import { useState } from "react";
import { defaultConsent, setConsent, type ConsentKey } from "@/lib/consent";

const choices: { key: ConsentKey; title: string; detail: string; disabled?: boolean }[] = [
  {
    key: "archive",
    title: "Personal archive",
    detail: "Keep a private record of stories and life events you choose to add.",
  },
  {
    key: "family",
    title: "Family access",
    detail: "Let a named person see items you select. This does not open the whole record.",
  },
  {
    key: "health",
    title: "Health information",
    detail: "A separate choice for health details. This preview does not collect any.",
  },
  {
    key: "research",
    title: "Research use",
    detail: "Allow an approved study to use a de-identified form later. Off by default.",
  },
  {
    key: "media",
    title: "Photographs and recordings",
    detail: "Media stays private until this choice is on for a specific item.",
  },
  {
    key: "preserve",
    title: "Preserve",
    detail: "Keep selected memories after death, if a future legal review allows it.",
  },
  {
    key: "remember",
    title: "Remember",
    detail: "Let designated people open selected memories later. This does not create an AI representation.",
  },
  {
    key: "interact",
    title: "Interact",
    detail: "Unavailable. An AI representation is not offered, and this preview cannot turn it on.",
    disabled: true,
  },
];

export function ConsentPanel() {
  const [state, setState] = useState(defaultConsent);
  const [savedNote, setSavedNote] = useState("");

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSavedNote("Nothing was saved. This preview has no account and no server record.");
      }}
    >
      <ul className="divide-y divide-line border-y border-line">
        {choices.map((choice) => (
          <li key={choice.key} className="py-4">
            <label className="flex gap-3">
              <input
                type="checkbox"
                className="mt-1 size-4"
                checked={state[choice.key]}
                disabled={choice.disabled}
                onChange={(event) => {
                  setState((current) => setConsent(current, choice.key, event.target.checked));
                  setSavedNote("");
                }}
              />
              <span>
                <span className="block text-navy">{choice.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-ink">{choice.detail}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {savedNote ? (
        <p className="text-sm" role="status">
          {savedNote}
        </p>
      ) : null}
      <button type="submit" className="inline-flex min-h-11 items-center bg-navy px-5 text-sm text-ivory">
        Review choices
      </button>
    </form>
  );
}
