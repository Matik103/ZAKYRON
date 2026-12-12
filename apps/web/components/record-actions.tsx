"use client";

import { useState } from "react";

const messages = {
  correction: "A correction was not sent. There is no stored record to change.",
  export: "An export was not created. This preview holds no personal file.",
  deletion: "A deletion request was not sent. Nothing about a real person is stored here.",
} as const;

export function RecordActions() {
  const [message, setMessage] = useState("");

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {(
          [
            ["correction", "Request correction"],
            ["export", "Export record"],
            ["deletion", "Request deletion"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy"
            onClick={() => setMessage(messages[key])}
          >
            {label}
          </button>
        ))}
      </div>
      {message ? (
        <p className="mt-4 text-sm" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
