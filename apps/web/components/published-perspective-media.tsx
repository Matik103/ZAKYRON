import type { PublishedPerspectiveMedia } from "@/lib/perspectives/published-media";

function mediaKind(mimeType: string) {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  return "file";
}

export function PublishedPerspectiveMediaList({
  items,
  compact = false,
  stacked = false,
  showCaption = true,
}: {
  items: PublishedPerspectiveMedia[];
  compact?: boolean;
  stacked?: boolean;
  showCaption?: boolean;
}) {
  if (!items.length) return null;

  return (
    <ul
      aria-label="Media published with this perspective"
      className={
        compact
          ? "mt-5 grid min-w-0 grid-cols-2 gap-3"
          : stacked
            ? "mt-8 grid min-w-0 grid-cols-1 gap-5"
            : "mt-7 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2"
      }
    >
      {items.map((item) => {
        const kind = mediaKind(item.mimeType);
        const mediaFrame = compact
          ? "aspect-[4/3] w-full bg-[#f5f1e8] object-contain"
          : "aspect-video max-h-[34rem] w-full bg-[#f5f1e8] object-contain";
        return (
          <li key={item.id} className="min-w-0 overflow-hidden rounded-sm border border-line bg-[#fbfaf7]">
            {!item.url ? (
              <p className="p-4 text-sm leading-relaxed text-slate">This file is not available to view.</p>
            ) : null}
            {item.url && kind === "image" ? (
              // Signed storage URLs expire and are not a stable next/image source.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.url}
                alt={`Image attached to this perspective: ${item.name}`}
                loading="lazy"
                decoding="async"
                className={mediaFrame}
              />
            ) : null}
            {item.url && kind === "video" ? (
              <video src={item.url} controls preload="metadata" playsInline className={compact ? "aspect-[4/3] w-full bg-navy object-contain" : "aspect-video max-h-[34rem] w-full bg-navy object-contain"}>
                Your browser cannot play this video.
              </video>
            ) : null}
            {item.url && kind === "audio" ? (
              <div className="flex min-h-28 flex-col justify-center gap-3 p-4">
                <p className="text-xs font-medium text-navy">Audio recording</p>
                <audio src={item.url} controls preload="metadata" className="w-full">
                  Your browser cannot play this recording.
                </audio>
              </div>
            ) : null}
            {item.url && kind === "file" ? (
              <div className="flex min-h-28 items-center gap-3 p-4">
                <span aria-hidden="true" className="text-xl text-gold-deep">↗</span>
                <a href={item.url} target="_blank" rel="noreferrer" className="min-w-0 break-all text-sm font-medium text-navy underline decoration-gold underline-offset-4">
                  Open {item.name}
                </a>
              </div>
            ) : null}
            {item.url && kind !== "file" && showCaption ? (
              <p className="break-all border-t border-line px-3 py-2 text-xs text-slate">{item.name}</p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
