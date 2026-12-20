"use server";

import { currentUser, createSupabaseServerClient } from "@/lib/supabase/server";
import { publicSupabaseConfig } from "@/lib/supabase/config";
import {
  inferMediaMime,
  isAllowedMediaMime,
  isArchiveMediaObjectPath,
  mediaContentMatches,
  sha256Hex,
  storedObjectSizeAndMime,
} from "@/lib/archive/media-content";
import type { ArchiveMediaInput, ArchiveMediaParent } from "@/lib/archive/media-types";

const BUCKET = "human-archive-private";
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const PARENT_TYPES = new Set([
  "human_record", "life_event", "evidence_item", "death_report", "perspective_contribution", "correction_request",
]);

function extensionFor(mime: string, name: string) {
  const extension = name.toLowerCase().match(/\.([a-z0-9]{1,8})$/)?.[1];
  const map: Record<string, string> = {
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
    "image/heic": "heic", "image/heif": "heif", "video/mp4": "mp4",
    "video/quicktime": "mov", "video/webm": "webm", "audio/mpeg": "mp3",
    "audio/mp4": "m4a", "audio/wav": "wav", "audio/x-wav": "wav",
    "audio/webm": "webm", "audio/ogg": "ogg", "application/pdf": "pdf",
  };
  return map[mime] ?? extension ?? "bin";
}

function parseMediaInputs(rawValue: FormDataEntryValue | null): ArchiveMediaInput[] | null {
  if (typeof rawValue !== "string" || !rawValue.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(rawValue);
    if (!Array.isArray(parsed) || parsed.length > 8) return null;
    return parsed as ArchiveMediaInput[];
  } catch {
    return null;
  }
}

async function objectIsAttached(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  path: string,
) {
  const { data } = await supabase
    .from("archive_media_attachments")
    .select("id")
    .eq("storage_object_path", path)
    .maybeSingle();
  return Boolean(data?.id);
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
  const mime = inferMediaMime(input.fileName, input.mimeType);
  if (!isAllowedMediaMime(mime)) return { error: "Choose a supported image, video, audio recording, or PDF." };
  if (!Number.isFinite(input.byteSize) || input.byteSize <= 0 || input.byteSize > MAX_FILE_BYTES) {
    return { error: "Each file must be smaller than 50 MB." };
  }
  const config = await publicSupabaseConfig();
  const supabase = await createSupabaseServerClient();
  if (!config || !supabase) return { error: "The private media service is unavailable." };

  await supabase.rpc("cleanup_abandoned_archive_media", { p_owner: user.id });

  const safeName = input.fileName.trim().slice(0, 240) || "archive-media";
  const path = `${user.id}/${input.parentType}/${crypto.randomUUID()}.${extensionFor(mime, safeName)}`;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path, { upsert: false });
  if (error || !data?.token) return { error: "A secure upload could not be prepared. Please try again." };
  return { path, token: data.token, url: config.url, anonKey: config.anonKey };
}

export async function releaseArchiveMediaForParent(
  parentType: ArchiveMediaParent,
  parentId: string,
): Promise<void> {
  const user = await currentUser();
  if (!user || !PARENT_TYPES.has(parentType) || !/^[0-9a-f-]{36}$/i.test(parentId)) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  const { data } = await supabase
    .from("archive_media_attachments")
    .select("storage_object_path")
    .eq("owner_user_id", user.id)
    .eq("parent_type", parentType)
    .eq("parent_id", parentId);
  const paths = (data ?? []).map((row) => row.storage_object_path);
  if (!paths.length) return;
  await supabase.from("archive_media_attachments").delete().eq("owner_user_id", user.id).eq("parent_type", parentType).eq("parent_id", parentId);
  await supabase.storage.from(BUCKET).remove(paths);
}

export async function deleteUnattachedArchiveMedia(path: string): Promise<void> {
  const user = await currentUser();
  if (!user || !path.startsWith(`${user.id}/`)) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  if (await objectIsAttached(supabase, path)) return;
  await supabase.storage.from(BUCKET).remove([path]);
}

export async function discardUnattachedArchiveMedia(rawValue: FormDataEntryValue | null): Promise<void> {
  const items = parseMediaInputs(rawValue);
  if (!items?.length) return;
  await Promise.all(items.map((item) => deleteUnattachedArchiveMedia(String(item.path ?? ""))));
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
  const items = parseMediaInputs(rawValue);
  if (items === null) {
    return { attached: 0, error: "The media list could not be read. Your text was saved; please attach the files again." };
  }
  if (!items.length) return { attached: 0 };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { attached: 0, error: "Your submission was saved, but media could not be attached." };

  const rows: Array<{
    owner_user_id: string; parent_type: ArchiveMediaParent; parent_id: string;
    storage_object_path: string; original_name: string; mime_type: string; byte_size: number;
    checksum_sha256: string; scan_status: "content_checked";
  }> = [];
  const uploadedPaths: string[] = [];
  for (const item of items) {
    const mime = inferMediaMime(String(item.name ?? ""), String(item.mimeType ?? ""));
    const path = String(item.path ?? "");
    const name = String(item.name ?? "").trim().slice(0, 240);
    if (!isArchiveMediaObjectPath(path, user.id, parentType) || !name || !isAllowedMediaMime(mime)) {
      await Promise.all(uploadedPaths.map((uploaded) => deleteUnattachedArchiveMedia(uploaded)));
      return { attached: 0, error: "One of the media files did not pass the ownership or file-type check." };
    }
    uploadedPaths.push(path);
    if (await objectIsAttached(supabase, path)) {
      const { data: existing } = await supabase
        .from("archive_media_attachments")
        .select("id, parent_type, parent_id")
        .eq("storage_object_path", path)
        .maybeSingle();
      if (existing?.parent_type === parentType && existing.parent_id === parentId) continue;
      await Promise.all(uploadedPaths.map((uploaded) => deleteUnattachedArchiveMedia(uploaded)));
      return { attached: 0, error: "One of the media files is already attached to another submission." };
    }
    const { data: object, error: infoError } = await supabase.storage.from(BUCKET).info(path);
    const { size: actualSize, mime: actualMime } = storedObjectSizeAndMime(object as {
      size?: number; contentType?: string; metadata?: Record<string, unknown> | null;
    } | null);
    if (infoError || !object || !Number.isFinite(actualSize) || actualSize <= 0 || actualSize > MAX_FILE_BYTES || !isAllowedMediaMime(actualMime)) {
      await Promise.all(uploadedPaths.map((uploaded) => deleteUnattachedArchiveMedia(uploaded)));
      return { attached: 0, error: "One of the uploaded files could not be verified. Please upload it again." };
    }
    const { data: blob, error: downloadError } = await supabase.storage.from(BUCKET).download(path);
    if (downloadError || !blob) {
      await Promise.all(uploadedPaths.map((uploaded) => deleteUnattachedArchiveMedia(uploaded)));
      return { attached: 0, error: "One of the uploaded files could not be verified. Please upload it again." };
    }
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (bytes.byteLength !== actualSize || !mediaContentMatches(actualMime, bytes)) {
      await Promise.all(uploadedPaths.map((uploaded) => deleteUnattachedArchiveMedia(uploaded)));
      return { attached: 0, error: "One of the uploaded files did not match its declared type or size." };
    }
    rows.push({
      owner_user_id: user.id,
      parent_type: parentType,
      parent_id: parentId,
      storage_object_path: path,
      original_name: name,
      mime_type: actualMime,
      byte_size: actualSize,
      checksum_sha256: await sha256Hex(bytes),
      scan_status: "content_checked",
    });
  }
  if (!rows.length) return { attached: items.length };
  const { error } = await supabase.from("archive_media_attachments").insert(rows);
  if (error) {
    const alreadyAttached = await Promise.all(rows.map((row) => objectIsAttached(supabase, row.storage_object_path)));
    if (alreadyAttached.every(Boolean)) return { attached: rows.length };
    await Promise.all(rows.map((row) => deleteUnattachedArchiveMedia(row.storage_object_path)));
    return { attached: 0, error: "Your submission was saved, but the private media could not be linked. Please try uploading again." };
  }
  return { attached: rows.length };
}
