import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { createClient } = require(join(dirname(fileURLToPath(import.meta.url)), "../../apps/web/node_modules/@supabase/supabase-js"));

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
const workdir = process.env.SUPABASE_WORKDIR || repoRoot;

function localStatus() {
  const raw = execFileSync("supabase", ["status", "-o", "json"], {
    cwd: workdir,
    encoding: "utf8",
  });
  return JSON.parse(raw);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const status = localStatus();
const url = status.API_URL;
const anon = status.ANON_KEY;
const service = status.SERVICE_ROLE_KEY;
assert(typeof url === "string" && /127\.0\.0\.1|localhost/.test(url), "Refusing to run Storage API checks outside a local disposable API");
assert(!String(url).includes("knkxdzaglerpytxafmjv"), "Refusing to run Storage API checks against the production project");

const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
const password = "media-test-only-password";
const stamp = Date.now();

async function makeUser(label, appMetadata = {}) {
  const email = `media-${label}-${stamp}@example.invalid`;
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: appMetadata,
  });
  if (created.error || !created.data.user) throw created.error ?? new Error("user create failed");
  const client = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const signed = await client.auth.signInWithPassword({ email, password });
  if (signed.error) throw signed.error;
  return { id: created.data.user.id, client };
}

async function sha256Hex(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
}

function storedSizeAndMime(info) {
  const metadata = info?.metadata ?? {};
  return {
    size: Number(info?.size ?? metadata.size ?? metadata.contentLength ?? 0),
    mime: String(info?.contentType ?? metadata.mimetype ?? metadata.contentType ?? ""),
    keys: Object.keys(info ?? {}),
    metadataKeys: Object.keys(metadata),
  };
}

const owner = await makeUser("owner");
const other = await makeUser("other");
const reviewer = await makeUser("reviewer", { atlas_reviewer: true });
const moderator = await makeUser("moderator", { zakyron_moderator: true });
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const path = `${owner.id}/human_record/${crypto.randomUUID()}.jpg`;

const signedUpload = await owner.client.storage.from("human-archive-private").createSignedUploadUrl(path, { upsert: false });
assert(!signedUpload.error && signedUpload.data?.token, `signed upload failed: ${signedUpload.error?.message ?? "no token"}`);

const anonClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
const uploaded = await anonClient.storage.from("human-archive-private").uploadToSignedUrl(path, signedUpload.data.token, jpeg, {
  contentType: "image/jpeg",
  upsert: false,
});
assert(!uploaded.error, `uploadToSignedUrl failed: ${uploaded.error?.message ?? "unknown"}`);

const info = await owner.client.storage.from("human-archive-private").info(path);
assert(!info.error && info.data, `owner info failed: ${info.error?.message ?? "missing"}`);
const observed = storedSizeAndMime(info.data);
assert(observed.size === jpeg.byteLength, `info size mismatch: ${JSON.stringify(observed)}`);
assert(observed.mime.includes("image/jpeg"), `info mime mismatch: ${JSON.stringify(observed)}`);

const download = await owner.client.storage.from("human-archive-private").download(path);
assert(!download.error && download.data, `owner download failed: ${download.error?.message ?? "missing"}`);

const otherDownload = await other.client.storage.from("human-archive-private").download(path);
assert(otherDownload.error, "owner B downloaded owner A object");

const otherDelete = await other.client.storage.from("human-archive-private").remove([path]);
assert(otherDelete.error || !(otherDelete.data ?? []).length, "owner B deleted owner A object");

const guessed = await other.client.storage.from("human-archive-private").download(`${owner.id}/human_record/${crypto.randomUUID()}.jpg`);
assert(guessed.error, "owner B downloaded a guessed owner A path");

const anonDownload = await anonClient.storage.from("human-archive-private").download(path);
assert(anonDownload.error, "anon downloaded a private object");

const invalidMime = await owner.client.storage.from("human-archive-private").upload(
  `${owner.id}/human_record/${crypto.randomUUID()}.bin`,
  jpeg,
  { contentType: "application/octet-stream", upsert: false },
);
assert(invalidMime.error, "invalid MIME upload was allowed");

const oversized = await owner.client.storage.from("human-archive-private").createSignedUploadUrl(
  `${owner.id}/human_record/${crypto.randomUUID()}.jpg`,
  { upsert: false },
);
if (!oversized.error && oversized.data?.token) {
  const huge = new Uint8Array(50 * 1024 * 1024 + 1);
  huge[0] = 0xff; huge[1] = 0xd8; huge[2] = 0xff;
  const oversizedUpload = await anonClient.storage.from("human-archive-private").uploadToSignedUrl(
    oversized.data.path,
    oversized.data.token,
    huge,
    { contentType: "image/jpeg", upsert: false },
  );
  assert(oversizedUpload.error, "oversized upload was allowed");
}

const signed = await owner.client.storage.from("human-archive-private").createSignedUrl(path, 2);
assert(!signed.error && signed.data?.signedUrl, `signed url failed: ${signed.error?.message ?? "missing"}`);
const firstFetch = await fetch(signed.data.signedUrl);
assert(firstFetch.ok, `signed url fetch failed: ${firstFetch.status}`);
await new Promise((resolve) => setTimeout(resolve, 3500));
const expiredFetch = await fetch(signed.data.signedUrl);
assert(!expiredFetch.ok, "signed url remained valid after expiry");

const overwrite = await owner.client.storage.from("human-archive-private").upload(path, jpeg, { upsert: true, contentType: "image/jpeg" });
assert(overwrite.error, "overwrite/upsert was allowed");

const forgedFolder = await owner.client.storage.from("human-archive-private").upload(
  `${other.id}/human_record/${crypto.randomUUID()}.jpg`,
  jpeg,
  { contentType: "image/jpeg", upsert: false },
);
assert(forgedFolder.error, "owner A uploaded into owner B folder");

const ownerRecord = await owner.client.from("human_records").insert({
  owner_user_id: owner.id,
  display_name: "Storage owner",
  birth_date_precision: "unknown",
}).select("id, record_code").single();
assert(!ownerRecord.error && ownerRecord.data, `owner record insert failed: ${ownerRecord.error?.message ?? "missing"}`);

const otherRecord = await other.client.from("human_records").insert({
  owner_user_id: other.id,
  display_name: "Storage reporter",
  birth_date_precision: "unknown",
}).select("id").single();
assert(!otherRecord.error && otherRecord.data, `reporter record insert failed: ${otherRecord.error?.message ?? "missing"}`);

const recordAttach = await owner.client.from("archive_media_attachments").insert({
  owner_user_id: owner.id,
  parent_type: "human_record",
  parent_id: ownerRecord.data.id,
  storage_object_path: path,
  original_name: "record.jpg",
  mime_type: "image/jpeg",
  byte_size: jpeg.byteLength,
  checksum_sha256: await sha256Hex(jpeg),
  scan_status: "content_checked",
});
assert(!recordAttach.error, `owner could not attach record media: ${recordAttach.error?.message ?? "unknown"}`);

const attachedDelete = await owner.client.storage.from("human-archive-private").remove([path]);
assert(attachedDelete.error || !(attachedDelete.data ?? []).length, "owner deleted an attached object");
const stillThere = await owner.client.storage.from("human-archive-private").download(path);
assert(!stillThere.error && stillThere.data, "attached object disappeared after owner delete attempt");

const reviewerPrivate = await reviewer.client.storage.from("human-archive-private").createSignedUrl(path, 60);
assert(reviewerPrivate.error || !reviewerPrivate.data?.signedUrl, "atlas reviewer signed a private human-record object");

const report = await other.client.rpc("submit_death_report_with_media", {
  p_record_code: ownerRecord.data.record_code,
  p_relationship_label: "Family member",
  p_occurred_on: "2020-01-01",
  p_date_precision: "day",
  p_place_label: null,
  p_location_precision: "unknown",
  p_location_latitude: null,
  p_location_longitude: null,
  p_geocoding_provider: null,
  p_source_type: "family_witness",
  p_source_description: "A family witness described the death in enough detail for review.",
  p_evidence_reference: null,
});
assert(!report.error && report.data, `eligible death report failed: ${report.error?.message ?? "no id"}`);

const reportPath = `${other.id}/death_report/${crypto.randomUUID()}.jpg`;
const reportUpload = await other.client.storage.from("human-archive-private").upload(reportPath, jpeg, {
  contentType: "image/jpeg",
  upsert: false,
});
assert(!reportUpload.error, `reporter upload failed: ${reportUpload.error?.message ?? "unknown"}`);
const reportAttach = await other.client.from("archive_media_attachments").insert({
  owner_user_id: other.id,
  parent_type: "death_report",
  parent_id: report.data,
  storage_object_path: reportPath,
  original_name: "report.jpg",
  mime_type: "image/jpeg",
  byte_size: jpeg.byteLength,
  checksum_sha256: await sha256Hex(jpeg),
  scan_status: "content_checked",
});
assert(!reportAttach.error, `reporter could not attach death-report media: ${reportAttach.error?.message ?? "unknown"}`);

const reviewerSigned = await reviewer.client.storage.from("human-archive-private").createSignedUrl(reportPath, 60);
assert(!reviewerSigned.error && reviewerSigned.data?.signedUrl, `reviewer signed death-report url failed: ${reviewerSigned.error?.message ?? "missing"}`);
const reviewerFetch = await fetch(reviewerSigned.data.signedUrl);
assert(reviewerFetch.ok, `reviewer signed death-report fetch failed: ${reviewerFetch.status}`);

const moderatorDeath = await moderator.client.storage.from("human-archive-private").createSignedUrl(reportPath, 60);
assert(moderatorDeath.error || !moderatorDeath.data?.signedUrl, "moderator signed death-report media");

const unknownReport = await other.client.rpc("submit_death_report_with_media", {
  p_record_code: "99999999-9999-4999-8999-999999999999",
  p_relationship_label: "Family member",
  p_occurred_on: "2020-01-01",
  p_date_precision: "day",
  p_place_label: null,
  p_location_precision: "unknown",
  p_location_latitude: null,
  p_location_longitude: null,
  p_geocoding_provider: null,
  p_source_type: "family_witness",
  p_source_description: "A family witness described the death in enough detail for review.",
  p_evidence_reference: null,
});
assert(!unknownReport.error && unknownReport.data == null, "unknown record code returned a report id");

await owner.client.from("archive_media_attachments").delete().eq("storage_object_path", path);
await other.client.from("archive_media_attachments").delete().eq("storage_object_path", reportPath);
await owner.client.storage.from("human-archive-private").remove([path]);
await other.client.storage.from("human-archive-private").remove([reportPath]);
await admin.auth.admin.deleteUser(owner.id);
await admin.auth.admin.deleteUser(other.id);
await admin.auth.admin.deleteUser(reviewer.id);
await admin.auth.admin.deleteUser(moderator.id);

console.log(JSON.stringify({
  signedUpload: "pass",
  info: observed,
  ownerDownload: "pass",
  crossOwnerDownload: "denied",
  crossOwnerDelete: "denied",
  guessedPath: "denied",
  anonDownload: "denied",
  invalidMime: "denied",
  oversized: "denied",
  signedUrlExpiry: "pass",
  overwrite: "denied",
  forgedFolder: "denied",
  attachedDelete: "denied",
  reviewerPrivateRecord: "denied",
  reviewerDeathReportSignedUrl: "pass",
  moderatorDeathReport: "denied",
  unknownDeathReportCode: "null",
}, null, 2));
