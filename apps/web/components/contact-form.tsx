"use client";

import { useState } from "react";
import type { FormEvent } from "react";

const inquiryTypes = [
  ["general", "General correspondence"],
  ["research", "Research and scientific collaboration"],
  ["institutional", "Institutional partnership"],
  ["archive", "Human archive and community history"],
  ["governance", "Governance, ethics, and stewardship"],
  ["media", "Media and speaking"],
];

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We could not submit your inquiry.");
      form.reset();
      setStatus("success");
      setMessage("Your inquiry has been received. Thank you for taking the time to contact ZAKYRON.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Your inquiry could not be submitted. Please try again later.");
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm text-navy">
          Your name
          <input name="fullName" required minLength={2} maxLength={120} autoComplete="name" className="mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2" />
        </label>
        <label className="block text-sm text-navy">
          Email address
          <input name="email" type="email" required maxLength={254} autoComplete="email" className="mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2" />
        </label>
      </div>
      <label className="block text-sm text-navy">
        Organisation <span className="text-slate">(optional)</span>
        <input name="organisation" maxLength={160} autoComplete="organization" className="mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2" />
      </label>
      <label className="block text-sm text-navy">
        What would you like to discuss?
        <select name="inquiryType" required defaultValue="" className="mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink">
          <option value="" disabled>Select a topic</option>
          {inquiryTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="block text-sm text-navy">
        Your message
        <textarea name="message" required minLength={20} maxLength={5000} rows={7} className="mt-2 w-full border border-line bg-white p-3 text-ink" placeholder="Tell us a little about your inquiry, the work you are involved in, or the collaboration you have in mind." />
      </label>
      <div className="hidden" aria-hidden="true">
        <label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <p className="text-xs leading-relaxed text-slate">Please do not include identity documents, medical records, private family histories, or other sensitive personal information. This form is for correspondence, not for submitting archive records.</p>
      <button type="submit" disabled={status === "sending"} className="inline-flex min-h-12 items-center bg-navy px-6 text-sm font-medium text-ivory transition-colors hover:bg-[#1b344f] disabled:cursor-wait disabled:opacity-60">
        {status === "sending" ? "Sending inquiry…" : "Send inquiry"}
      </button>
      {message ? <p role="status" aria-live="polite" className={`text-sm leading-relaxed ${status === "error" ? "text-red-800" : "text-teal"}`}>{message}</p> : null}
    </form>
  );
}
