import type { PublishedPerspectiveMedia } from "@/lib/perspectives/published-media";

function mediaKind(mimeType: string) {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  return "file";
}

export function PublishedPerspectiveMediaList({ items }: { items: PublishedPerspectiveMedia[] }) {
  if (!items.length) return null;

  return (
    <ul className="mt-4 space-y-4">
      {items.map((item) => {
        const kind = mediaKind(item.mimeType);
        return (
          <li key={item.id} className="min-w-0">
            {!item.url ? <p className="text-sm text-slate">{item.name} is attached to this contribution, but the file is unavailable.</p> : null}
            {item.url && kind === "image" ? (
              // Signed storage URLs expire and are not a stable next/image source.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.url} alt={item.name} className="max-h-[32rem] w-full rounded-sm border border-line bg-[#fbfaf7] object-contain" />
            ) : null}
            {item.url && kind === "video" ? (
              <video src={item.url} controls preload="metadata" className="max-h-[32rem] w-full rounded-sm border border-line bg-navy">
                Your browser cannot play this video.
              </video>
            ) : null}
            {item.url && kind === "audio" ? (
              <audio src={item.url} controls preload="metadata" className="w-full">
                Your browser cannot play this recording.
              </audio>
            ) : null}
            {item.url && kind === "file" ? (
              <a href={item.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center border border-navy px-3 text-sm text-navy underline underline-offset-2">
                Open {item.name}
              </a>
            ) : null}
            {item.url && kind !== "file" ? <p className="mt-2 text-xs text-slate">{item.name}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}
