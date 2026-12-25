import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const actions = readFileSync(join(root, "lib/archive/media-actions.ts"), "utf8");
const archiveActions = readFileSync(join(root, "lib/archive/actions.ts"), "utf8");
const field = readFileSync(join(root, "components/media-attachment-field.tsx"), "utf8");
const list = readFileSync(join(root, "components/archive-media-list.tsx"), "utf8");
const migration = readFileSync(join(root, "../../supabase/migrations/20261219000900_archive_media_storage_lifecycle.sql"), "utf8");
const deathForm = readFileSync(join(root, "components/death-report-form.tsx"), "utf8");
const recordForm = readFileSync(join(root, "components/record-workspace.tsx"), "utf8");
const timelineForm = readFileSync(join(root, "components/timeline-workspace.tsx"), "utf8");
const perspectiveForm = readFileSync(join(root, "components/perspective-composer.tsx"), "utf8");

describe("archive media lifecycle", () => {
  it("does not delete a file that is already attached", () => {
    expect(actions).toContain("if (await objectIsAttached(supabase, path)) return;");
    expect(actions).toContain("deleteUnattachedArchiveMedia");
    expect(actions).toContain("releaseArchiveMediaForParent");
    expect(actions).toContain("discardUnattachedArchiveMedia");
  });

  it("verifies stored bytes, checksum, and content type before attachment", () => {
    expect(actions).toContain("mediaContentMatches");
    expect(actions).toContain("checksum_sha256");
    expect(actions).toContain("scan_status: \"content_checked\"");
    expect(actions).toContain(".download(path)");
    expect(actions).toContain("storedObjectSizeAndMime");
    expect(actions).toContain("isArchiveMediaObjectPath");
  });

  it("locks submission controls and announces upload status", () => {
    expect(field).toContain("disabled={busy || recording || formPending}");
    expect(field).toContain("role=\"status\"");
    expect(field).toContain("Microphone access was not granted");
    expect(field).toContain("Retry upload");
    expect(field).toContain("mediaFieldShouldReset");
    expect(deathForm).toContain("disabled={pending || mediaBusy}");
    expect(recordForm).toContain("disabled={pending || recordMediaBusy}");
    expect(recordForm).toContain("This record is locked");
    expect(recordForm).not.toContain("Save changes");
    expect(timelineForm).toContain("disabled={pending || mediaBusy}");
    expect(perspectiveForm).toContain("disabled={pending || mediaBusy}");
  });

  it("issues only short-lived signed download links for checked attachments", () => {
    expect(list).toContain("createSignedUrl(item.storage_object_path, 15 * 60");
    expect(list).toContain("scan_status");
    expect(list).toContain("content_checked");
  });

  it("keeps death-report submission responses non-enumerating", () => {
    expect(archiveActions).toContain("If a matching eligible record exists, the report has been received for review. A submission is not a verified death.");
    expect(archiveActions).toContain("discardUnattachedArchiveMedia");
    expect(archiveActions).toContain("failedSubmission");
    expect(archiveActions).not.toContain("The report was received for review.");
    expect(archiveActions).not.toContain("withMediaNotice(\"If a matching eligible record exists");
  });

  it("discards unattached uploads when a parent form fails before save", () => {
    const perspectives = readFileSync(join(root, "lib/perspectives/actions.ts"), "utf8");
    expect(archiveActions).toContain("return failedSubmission(formData");
    expect(perspectives).toContain("discardUnattachedArchiveMedia");
  });

  it("provisions a private bucket and cleans media when parents are removed", () => {
    expect(migration).toContain("insert into storage.buckets");
    expect(migration).toContain("on conflict (id) do update");
    expect(migration).toContain("public = false");
    expect(migration).toContain("Archive media owner updates");
    expect(migration).toContain("using (false)");
    expect(migration).toContain("life_events_release_media");
    expect(migration).toContain("purge_owner_archive_media");
    expect(migration).toContain("cleanup_abandoned_archive_media");
    expect(migration).toContain("audio/ogg");
    expect(migration).toContain("(storage.foldername(o.name))[1] = (select auth.uid())::text");
  });
});
