/** @vitest-environment jsdom */

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MediaAttachmentField } from "@/components/media-attachment-field";

const createArchiveMediaUpload = vi.fn();
const deleteUnattachedArchiveMedia = vi.fn();
const uploadToSignedUrl = vi.fn();

vi.mock("@/lib/archive/media-actions", () => ({
  createArchiveMediaUpload: (...args: unknown[]) => createArchiveMediaUpload(...args),
  deleteUnattachedArchiveMedia: (...args: unknown[]) => deleteUnattachedArchiveMedia(...args),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    storage: {
      from: () => ({
        uploadToSignedUrl: (...args: unknown[]) => uploadToSignedUrl(...args),
      }),
    },
  }),
}));

function jpegFile(name = "photo.jpg") {
  return new File([Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])], name, { type: "image/jpeg" });
}

describe("MediaAttachmentField", () => {
  beforeEach(() => {
    createArchiveMediaUpload.mockReset();
    deleteUnattachedArchiveMedia.mockReset();
    uploadToSignedUrl.mockReset();
    deleteUnattachedArchiveMedia.mockResolvedValue(undefined);
    createArchiveMediaUpload.mockResolvedValue({
      path: "owner/human_record/11111111-1111-4111-8111-111111111111.jpg",
      token: "signed-token",
      url: "http://127.0.0.1:54321",
      anonKey: "anon",
    });
    uploadToSignedUrl.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    cleanup();
  });

  it("uploads a selected file, announces status, and can remove it", async () => {
    const user = userEvent.setup();
    const onBusyChange = vi.fn();
    render(<MediaAttachmentField parentType="human_record" onBusyChange={onBusyChange} />);

    await user.upload(screen.getByLabelText("Choose media"), jpegFile());

    expect(await screen.findByText(/photo.jpg/)).toBeTruthy();
    expect(screen.getByText("File uploaded and ready to attach.")).toBeTruthy();
    expect(onBusyChange).toHaveBeenCalledWith(true);
    expect(onBusyChange).toHaveBeenCalledWith(false);

    await user.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => {
      expect(screen.queryByText(/photo.jpg/)).toBeNull();
    });
    expect(deleteUnattachedArchiveMedia).toHaveBeenCalledWith("owner/human_record/11111111-1111-4111-8111-111111111111.jpg");
    expect(screen.getByText("Attachment removed.")).toBeTruthy();
  });

  it("keeps the form unlocked after an upload failure and retries the same file", async () => {
    const user = userEvent.setup();
    uploadToSignedUrl.mockResolvedValueOnce({ error: { message: "network" } });
    render(<MediaAttachmentField parentType="human_record" />);

    await user.upload(screen.getByLabelText("Choose media"), jpegFile("retry.jpg"));
    expect(await screen.findByText("retry.jpg: upload failed. Please try again.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retry upload" })).toBeTruthy();

    uploadToSignedUrl.mockResolvedValueOnce({ error: null });
    await user.click(screen.getByRole("button", { name: "Retry upload" }));
    expect(await screen.findByText(/retry.jpg/)).toBeTruthy();
    expect(screen.getByText("File uploaded and ready to attach.")).toBeTruthy();
  });

  it("announces microphone denial and leaves capture controls available", async () => {
    const user = userEvent.setup();
    const getUserMedia = vi.fn().mockRejectedValue(new Error("denied"));
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    Object.defineProperty(window, "MediaRecorder", {
      configurable: true,
      writable: true,
      value: class {
        static isTypeSupported() { return true; }
      },
    });

    render(<MediaAttachmentField parentType="human_record" />);
    await user.click(screen.getByRole("button", { name: "Record audio" }));

    expect(await screen.findByText(/Microphone access was not granted/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Record audio" })).toHaveProperty("disabled", false);
    expect(screen.getByLabelText("Choose media")).toHaveProperty("disabled", false);
  });

  it("locks file, capture, and recording controls while the parent form is submitting", () => {
    render(<MediaAttachmentField parentType="human_record" formPending />);
    expect(screen.getByLabelText("Choose media")).toHaveProperty("disabled", true);
    expect(screen.getByLabelText("Take photo")).toHaveProperty("disabled", true);
    expect(screen.getByLabelText("Record video")).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: "Record audio" })).toHaveProperty("disabled", true);
  });

  it("clears uploaded files after a successful save and keeps them after an error", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <MediaAttachmentField parentType="human_record" formPending={false} submissionMessage="" />,
    );
    await user.upload(screen.getByLabelText("Choose media"), jpegFile("keep.jpg"));
    expect(await screen.findByText(/keep.jpg/)).toBeTruthy();

    rerender(<MediaAttachmentField parentType="human_record" formPending submissionMessage="" />);
    rerender(
      <MediaAttachmentField
        parentType="human_record"
        formPending={false}
        submissionMessage="The archive could not save that change."
      />,
    );
    expect(screen.getByText(/keep.jpg/)).toBeTruthy();

    rerender(<MediaAttachmentField parentType="human_record" formPending submissionMessage="The archive could not save that change." />);
    rerender(
      <MediaAttachmentField
        parentType="human_record"
        formPending={false}
        submissionMessage="Your provisional record is saved. It is self-reported and not verified. Media attached privately."
      />,
    );
    await waitFor(() => {
      expect(screen.queryByText(/keep.jpg/)).toBeNull();
    });
    expect(screen.queryByText("File uploaded and ready to attach.")).toBeNull();
  });
});
