"use server";

import { currentUser, createSupabaseServerClient } from "@/lib/supabase/server";
import { publicSupabaseConfig } from "@/lib/supabase/config";

const BUCKET = "human-archive-private";
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif",
  "video/mp4", "video/quicktime", "video/webm",
  "audio/mpeg", "audio/mp4", "audio/wav", "audio/x-wav", "audio/webm",
  "application/pdf",
]);
const PARENT_TYPES = new Set([
  "human_record", "life_event", "evidence_item", "death_report", "perspective_contribution", "correction_request",
]);

export type ArchiveMediaParent = "human_record" | "life_event" | "evidence_item" | "death_report" | "perspective_contribution" | "correction_request";
export type ArchiveMediaInput = { path: string; name: string; mimeType: string; byteSize: number };

function cleanMime(value: string) {
  return value.toLowerCase().split(";")[0].trim();
}

function extensionFor(mime: string, name: string) {
  const extension = name.toLowerCase().match(/\.([a-z0-9]{1,8})$/)?.[1];
  if (extension) return extension;
  const map: Record<string, string> = {
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
    "image/heic": "heic", "image/heif": "heif", "video/mp4": "mp4",
    "video/quicktime": "mov", "video/webm": "webm", "audio/mpeg": "mp3",
    "audio/mp4": "m4a", "audio/wav": "wav", "audio/x-wav": "wav",
    "audio/webm": "webm", "application/pdf": "pdf",
  };
  return map[mime] ?? extension ?? "bin";
}

export async function createArchiveMediaUpload(input: {
  parentType: ArchiveMediaParent;
  fileName: string;
  mimeType: string;
  byteSize: number;
}): Promise<{ error: string } | { path: string; token: string; url: string; anonKey: string }> {
  const user = await currentUser();
  if (!user) return { error: "Sign in before uploading archive media." };
  if (!PARENT_TYPES.has(input.parentType)) return { error: "This form does not accept this media type." };
  const mime = cleanMime(input.mimeType);
  if (!ALLOWED_TYPES.has(mime)) return { error: "Choose a supported image, video, audio recording, or PDF." };
  if (!Number.isFinite(input.byteSize) || input.byteSize <= 0 || input.byteSize > MAX_FILE_BYTES) {
    return { error: "Each file must be smaller than 50 MB." };
  }
  const config = await publicSupabaseConfig();
  const supabase = await createSupabaseServerClient();
  if (!config || !supabase) return { error: "The private media service is unavailable." };

  const safeName = input.fileName.trim().slice(0, 240) || "archive-media";
  const path = `${user.id}/${input.parentType}/${crypto.randomUUID()}.${extensionFor(mime, safeName)}`;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path, { upsert: false });
  if (error || !data?.token) return { error: "A secure upload could not be prepared. Please try again." };
  return { path, token: data.token, url: config.url, anonKey: config.anonKey };
}

export async function deleteUnattachedArchiveMedia(path: string): Promise<void> {
  const user = await currentUser();
  if (!user || !path.startsWith(`${user.id}/`)) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  await supabase.storage.from(BUCKET).remove([path]);
}

export async function attachArchiveMediaToParent(
  parentType: ArchiveMediaParent,
  parentId: string,
  rawValue: FormDataEntryValue | null,
): Promise<{ attached: number; error?: string }> {
  const user = await currentUser();
  if (!user) return { attached: 0, error: "Sign in before attaching media." };
  if (!PARENT_TYPES.has(parentType) || !/^[0-9a-f-]{36}$/i.test(parentId)) {
    return { attached: 0, error: "The media attachment target is invalid." };
  }
  if (typeof rawValue !== "string" || !rawValue.trim()) return { attached: 0 };
  let items: ArchiveMediaInput[];
  try {
    const parsed: unknown = JSON.parse(rawValue);
    if (!Array.isArray(parsed) || parsed.length > 8) throw new Error("invalid");
    items = parsed as ArchiveMediaInput[];
  } catch {
    return { attached: 0, error: "The media list could not be read. Your text was saved; please attach the files again." };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { attached: 0, error: "Your submission was saved, but media could not be attached." };

  const rows: Array<{
    owner_user_id: string; parent_type: ArchiveMediaParent; parent_id: string;
    storage_object_path: string; original_name: string; mime_type: string; byte_size: number;
  }> = [];
  for (const item of items) {
    const mime = cleanMime(String(item.mimeType ?? ""));
    const path = String(item.path ?? "");
    const name = String(item.name ?? "").trim().slice(0, 240);
    if (!path.startsWith(`${user.id}/${parentType}/`) || !name || !ALLOWED_TYPES.has(mime)) {
      return { attached: 0, error: "One of the media files did not pass the ownership or file-type check." };
    }
    const { data: object, error: infoError } = await supabase.storage.from(BUCKET).info(path);
    const metadata = object?.metadata as Record<string, unknown> | undefined;
    const actualSize = Number(metadata?.size ?? item.byteSize);
    const actualMime = cleanMime(String(metadata?.mimetype ?? mime));
    if (infoError || !object || !Number.isFinite(actualSize) || actualSize <= 0 || actualSize > MAX_FILE_BYTES || !ALLOWED_TYPES.has(actualMime)) {
      return { attached: 0, error: "One of the uploaded files could not be verified. Please upload it again." };
    }
    rows.push({
      owner_user_id: user.id,
      parent_type: parentType,
      parent_id: parentId,
      storage_object_path: path,
      original_name: name,
      mime_type: actualMime,
      byte_size: actualSize,
    });
  }
  const { error } = await supabase.from("archive_media_attachments").insert(rows);
  if (error) {
    await supabase.storage.from(BUCKET).remove(rows.map((row) => row.storage_object_path));
    return { attached: 0, error: "Your submission was saved, but the private media could not be linked. Please try uploading again." };
  }
  return { attached: rows.length };
}
