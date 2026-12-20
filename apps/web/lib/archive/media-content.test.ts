import { describe, expect, it } from "vitest";
import {
  hasDangerousMediaSignature,
  inferMediaMime,
  isArchiveMediaObjectPath,
  mediaContentMatches,
  mediaFieldShouldReset,
  sha256Hex,
  sniffMediaMime,
  storedObjectSizeAndMime,
} from "@/lib/archive/media-content";

function bytes(values: number[]) {
  return new Uint8Array(values);
}

describe("archive media content checks", () => {
  it("accepts matching image, pdf, and audio signatures", () => {
    expect(sniffMediaMime(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(mediaContentMatches("image/jpeg", bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(mediaContentMatches("application/pdf", new TextEncoder().encode("%PDF-1.7\n"))).toBe(true);
    expect(mediaContentMatches("audio/ogg", new TextEncoder().encode("OggS........"))).toBe(true);
  });

  it("rejects mismatched MIME types, oversized claims, and executable payloads", () => {
    expect(mediaContentMatches("image/png", bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe(false);
    expect(mediaContentMatches("application/pdf", new TextEncoder().encode("not-a-pdf"))).toBe(false);
    expect(hasDangerousMediaSignature(bytes([0x4d, 0x5a, 0x90, 0x00]))).toBe(true);
    expect(mediaContentMatches("application/pdf", bytes([0x4d, 0x5a, 0x90, 0x00]))).toBe(false);
    expect(mediaContentMatches("image/jpeg", new Uint8Array())).toBe(false);
  });

  it("infers a mobile capture MIME type when the browser omits file.type", () => {
    expect(inferMediaMime("IMG_1001.JPG", "")).toBe("image/jpeg");
    expect(inferMediaMime("clip.MOV", "application/octet-stream")).toBe("video/quicktime");
    expect(inferMediaMime("note.m4a", "")).toBe("audio/mp4");
    expect(inferMediaMime("scan.pdf", "application/pdf")).toBe("application/pdf");
  });

  it("reads Storage info() size and MIME from SDK v2 and legacy metadata shapes", () => {
    expect(storedObjectSizeAndMime({ size: 12, contentType: "image/jpeg" })).toEqual({ size: 12, mime: "image/jpeg" });
    expect(storedObjectSizeAndMime({ metadata: { size: 18, mimetype: "application/pdf" } })).toEqual({ size: 18, mime: "application/pdf" });
    expect(storedObjectSizeAndMime(null).mime).toBe("");
  });

  it("accepts only owner-scoped object keys for the expected parent type", () => {
    const owner = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    expect(isArchiveMediaObjectPath(`${owner}/human_record/11111111-1111-4111-8111-111111111111.jpg`, owner, "human_record")).toBe(true);
    expect(isArchiveMediaObjectPath(`${owner}/life_event/11111111-1111-4111-8111-111111111111.jpg`, owner, "human_record")).toBe(false);
    expect(isArchiveMediaObjectPath(`bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/human_record/11111111-1111-4111-8111-111111111111.jpg`, owner, "human_record")).toBe(false);
  });

  it("resets the attachment field after a successful save and keeps files after an error", () => {
    expect(mediaFieldShouldReset("Your provisional record is saved. It is self-reported and not verified. Media attached privately.")).toBe(true);
    expect(mediaFieldShouldReset("If a matching eligible record exists, the report has been received for review. A submission is not a verified death.")).toBe(true);
    expect(mediaFieldShouldReset("Your contribution was saved. One of the uploaded files could not be verified. Please upload it again.")).toBe(false);
    expect(mediaFieldShouldReset("The archive could not save that change.")).toBe(false);
  });

  it("computes a stable SHA-256 checksum", async () => {
    await expect(sha256Hex(new TextEncoder().encode("zakyron-media"))).resolves.toMatch(/^[0-9a-f]{64}$/);
  });
});
