const MAX_FILE_BYTES = 50 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif",
  "video/mp4", "video/quicktime", "video/webm",
  "audio/mpeg", "audio/mp4", "audio/wav", "audio/x-wav", "audio/webm", "audio/ogg",
  "application/pdf",
]);

function startsWith(bytes: Uint8Array, signature: number[], offset = 0) {
  return signature.every((value, index) => bytes[offset + index] === value);
}

function ascii(bytes: Uint8Array, start: number, length: number) {
  return String.fromCharCode(...bytes.slice(start, start + length));
}

export function cleanMediaMime(value: string) {
  return value.toLowerCase().split(";")[0].trim();
}

export function isAllowedMediaMime(value: string) {
  return ALLOWED_TYPES.has(cleanMediaMime(value));
}

const EXTENSION_MIME: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  heic: "image/heic", heif: "image/heif", mp4: "video/mp4", mov: "video/quicktime",
  webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav",
  ogg: "audio/ogg", pdf: "application/pdf",
};

export function inferMediaMime(fileName: string, declaredType: string) {
  const declared = cleanMediaMime(declaredType);
  if (declared && declared !== "application/octet-stream" && isAllowedMediaMime(declared)) {
    return declared;
  }
  const extension = fileName.toLowerCase().match(/\.([a-z0-9]{1,8})$/)?.[1] ?? "";
  return EXTENSION_MIME[extension] ?? declared;
}

export function storedObjectSizeAndMime(object: {
  size?: number;
  contentType?: string;
  metadata?: Record<string, unknown> | null;
} | null) {
  const metadata = object?.metadata ?? undefined;
  const size = Number(object?.size ?? metadata?.size ?? metadata?.contentLength ?? Number.NaN);
  const mime = cleanMediaMime(String(
    object?.contentType ?? metadata?.mimetype ?? metadata?.contentType ?? "",
  ));
  return { size, mime };
}

export function mediaFieldShouldReset(message: string) {
  if (!message.trim()) return false;
  if (/could not|failed|please |check the|unavailable|invalid|sign in|not enabled|not yet|choose a|add a |describe /i.test(message)) {
    return false;
  }
  return /saved|submitted|received|created|recorded|attached privately/i.test(message);
}

export function isArchiveMediaObjectPath(path: string, ownerId: string, parentType: string) {
  const escapedOwner = ownerId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const escapedParent = parentType.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escapedOwner}/${escapedParent}/[0-9a-f-]{36}\\.[a-z0-9]{1,8}$`, "i").test(path);
}

export function sniffMediaMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (bytes.length >= 8 && startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "image/webp";
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WAVE") return "audio/wav";
  if (bytes.length >= 4 && ascii(bytes, 0, 4) === "OggS") return "audio/ogg";
  if (bytes.length >= 4 && startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return "video/webm";
  if (bytes.length >= 5 && ascii(bytes, 0, 5) === "%PDF-") return "application/pdf";
  if (bytes.length >= 3 && ascii(bytes, 0, 3) === "ID3") return "audio/mpeg";
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) return "audio/mpeg";
  if (bytes.length >= 12 && ascii(bytes, 4, 4) === "ftyp") {
    const brand = ascii(bytes, 8, 4).toLowerCase();
    if (brand.startsWith("hei") || brand === "mif1" || brand === "msf1") return "image/heic";
    if (brand === "qt  ") return "video/quicktime";
    if (brand === "m4a " || brand === "m4b ") return "audio/mp4";
    return "video/mp4";
  }
  return null;
}

export function hasDangerousMediaSignature(bytes: Uint8Array) {
  if (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) return true;
  if (bytes.length >= 4 && startsWith(bytes, [0x7f, 0x45, 0x4c, 0x46])) return true;
  const head = ascii(bytes, 0, Math.min(bytes.length, 64)).toLowerCase();
  return head.startsWith("#!") || head.includes("<?php") || head.includes("<script");
}

export function mediaContentMatches(declaredMime: string, bytes: Uint8Array) {
  if (bytes.length <= 0 || bytes.length > MAX_FILE_BYTES) return false;
  if (hasDangerousMediaSignature(bytes)) return false;
  const declared = cleanMediaMime(declaredMime);
  if (!ALLOWED_TYPES.has(declared)) return false;
  const sniffed = sniffMediaMime(bytes);
  if (!sniffed) return false;
  if (declared === sniffed) return true;
  if ((declared === "audio/x-wav" && sniffed === "audio/wav") || (declared === "audio/wav" && sniffed === "audio/x-wav")) return true;
  if ((declared === "image/heif" && sniffed === "image/heic") || (declared === "image/heic" && sniffed === "image/heif")) return true;
  if (declared === "audio/webm" && sniffed === "video/webm") return true;
  if (declared === "video/webm" && sniffed === "video/webm") return true;
  return false;
}

export async function sha256Hex(bytes: Uint8Array) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest("SHA-256", copy);
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
}
