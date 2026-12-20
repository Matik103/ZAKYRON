import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ArchiveMediaParent } from "@/lib/archive/media-types";

function sizeLabel(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export async function ArchiveMediaList({
  parentType,
  parentId,
  title = "Attached media",
}: {
  parentType: ArchiveMediaParent;
  parentId: string;
  title?: string;
}) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("archive_media_attachments")
    .select("id, original_name, mime_type, byte_size, storage_object_path, scan_status")
    .eq("parent_type", parentType)
    .eq("parent_id", parentId)
    .eq("scan_status", "content_checked")
    .order("created_at", { ascending: true });
  if (!data?.length) return null;

  const files = await Promise.all(data.map(async (item) => {
    const { data: signed } = await supabase.storage
      .from("human-archive-private")
      .createSignedUrl(item.storage_object_path, 15 * 60, { download: item.original_name });
    return signed?.signedUrl ? { ...item, url: signed.signedUrl } : null;
  }));
  const available = files.filter((item): item is NonNullable<typeof item> => Boolean(item));
  if (!available.length) return null;

  return (
    <section className="mt-4 border-t border-line pt-3">
      <h4 className="text-xs font-medium uppercase tracking-wider text-gold-deep">{title}</h4>
      <ul className="mt-2 space-y-2">
        {available.map((item) => (
          <li key={item.id} className="flex min-w-0 items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-navy">{item.original_name} <span className="text-xs text-slate">· {sizeLabel(item.byte_size)}</span></span>
            <a href={item.url} target="_blank" rel="noreferrer" className="min-h-10 shrink-0 border border-navy px-3 py-2 text-xs text-navy underline underline-offset-2">Open file</a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] leading-relaxed text-slate">Private file links expire after 15 minutes. Access is limited to the record owner or an authorised reviewer.</p>
    </section>
  );
}
