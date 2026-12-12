"use client";

import { useState, type FormEvent } from "react";

type Field = {
  name: string;
  label: string;
  type?: "text" | "email";
  multiline?: boolean;
};

export function LocalNoticeForm({
  fields,
  submitLabel,
  heldMessage,
}: {
  fields: Field[];
  submitLabel: string;
  heldMessage: string;
}) {
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const missing = fields.find((field) => String(data.get(field.name) ?? "").trim() === "");
    if (missing) {
      setNotice("");
      setError(`Enter ${missing.label.toLowerCase()} before continuing.`);
      return;
    }
    setError("");
    setNotice(heldMessage);
    event.currentTarget.reset();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {fields.map((field) => (
        <label key={field.name} className="block">
          <span className="text-sm text-navy">{field.label}</span>
          {field.multiline ? (
            <textarea
              name={field.name}
              rows={5}
              className="mt-2 w-full border border-line bg-white px-3 py-2"
              onChange={() => setError("")}
            />
          ) : (
            <input
              name={field.name}
              type={field.type ?? "text"}
              autoComplete="off"
              className="mt-2 w-full border border-line bg-white px-3 py-3"
              onChange={() => setError("")}
            />
          )}
        </label>
      ))}
      {error ? (
        <p className="text-sm text-ink" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="border border-teal/40 bg-white px-3 py-3 text-sm" role="status">
          {notice}
        </p>
      ) : null}
      <button type="submit" className="inline-flex min-h-11 items-center bg-navy px-5 text-sm text-ivory">
        {submitLabel}
      </button>
    </form>
  );
}
