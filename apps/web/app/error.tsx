"use client";

import { useEffect } from "react";
import { isStaleServerAction, recoverStaleServerAction } from "@/lib/stale-server-action";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  const stale = isStaleServerAction(error);

  useEffect(() => {
    if (stale) recoverStaleServerAction();
  }, [stale]);

  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-4xl text-navy">{stale ? "The site was updated." : "This page could not be shown."}</h1>
      <p className="mt-4 leading-relaxed">
        {stale
          ? "Refresh this page, then approve, return, or cancel again. The interrupted action did not publish the submission."
          : "Something interrupted this page. You can try again."}
      </p>
      <button
        type="button"
        onClick={() => {
          if (stale) window.location.reload();
          else reset();
        }}
        className="mt-6 inline-flex min-h-11 items-center bg-navy px-5 text-sm text-ivory"
      >
        {stale ? "Refresh" : "Try again"}
      </button>
    </main>
  );
}
