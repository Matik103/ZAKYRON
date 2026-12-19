export default function PerspectivesLoading() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-16" aria-busy="true" aria-live="polite">
      <p className="text-sm text-slate">Loading Human Perspectives…</p>
      <div className="mt-6 h-10 w-2/3 animate-pulse bg-line" />
      <div className="mt-4 h-4 w-full animate-pulse bg-line" />
      <div className="mt-2 h-4 w-5/6 animate-pulse bg-line" />
    </main>
  );
}
