"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-4xl text-navy">This page could not be shown.</h1>
      <p className="mt-4 leading-relaxed">Something interrupted this page. You can try again.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-11 items-center bg-navy px-5 text-sm text-ivory"
      >
        Try again
      </button>
    </main>
  );
}
