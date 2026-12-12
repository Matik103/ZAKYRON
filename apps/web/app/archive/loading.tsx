export default function ArchiveLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <p className="text-sm text-slate">Loading the archive preview.</p>
      <div className="mt-6 h-8 w-2/3 animate-pulse bg-line" />
      <div className="mt-4 h-4 w-full animate-pulse bg-line" />
      <div className="mt-2 h-4 w-5/6 animate-pulse bg-line" />
    </div>
  );
}
