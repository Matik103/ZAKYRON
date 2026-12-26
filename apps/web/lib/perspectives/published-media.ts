import { createSupabaseServerClient } from "@/lib/supabase/server";

export type PublishedPerspectiveMedia = {
  id: string;
  parentId: string;
  name: string;
  mimeType: string;
  url: string;
};

export async function loadPublishedPerspectiveMedia(parentIds: string[]) {
  const media = new Map<string, PublishedPerspectiveMedia[]>();
  if (!parentIds.length) return media;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return media;

  const { data, error } = await supabase.rpc("published_perspective_media", {
    p_parent_ids: parentIds,
  });
  const rows = (data ?? []) as Array<{
    id: string;
    parent_id: string;
    original_name: string;
    mime_type: string;
    storage_object_path: string;
  }>;
  if (error || !rows.length) return media;

  const signed = await Promise.all(rows.map(async (item) => {
    const { data: urlData } = await supabase.storage
      .from("human-archive-private")
      .createSignedUrl(item.storage_object_path, 60 * 60);
    if (!urlData?.signedUrl) return null;
    return {
      id: item.id,
      parentId: item.parent_id,
      name: item.original_name,
      mimeType: item.mime_type,
      url: urlData.signedUrl,
    } satisfies PublishedPerspectiveMedia;
  }));

  for (const item of signed) {
    if (!item) continue;
    const current = media.get(item.parentId) ?? [];
    current.push(item);
    media.set(item.parentId, current);
  }
  return media;
}
