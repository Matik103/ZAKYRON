/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PerspectiveDiscussion } from "@/components/perspective-discussion";

vi.mock("@/lib/perspectives/actions", () => ({
  createPerspectiveComment: async () => "",
  reportPerspectiveTarget: async () => "",
  updatePerspectiveComment: async () => "",
  deletePerspectiveComment: async () => undefined,
}));

afterEach(() => cleanup());

const comments = [
  { id: "c1", parent_comment_id: null, body: "A published response for public reading.", created_at: "2026-12-01T00:00:00.000Z" },
  { id: "c2", parent_comment_id: "c1", body: "A one-level reply.", created_at: "2026-12-02T00:00:00.000Z" },
];

describe("PerspectiveDiscussion", () => {
  it("shows report and reply controls without social engagement patterns", () => {
    render(
      <PerspectiveDiscussion
        contributionId="p1"
        comments={comments}
        signedIn
        discussionOpen
      />,
    );
    expect(screen.getByRole("heading", { name: "Discussion" })).toBeTruthy();
    expect(screen.getByText("A published response for public reading.")).toBeTruthy();
    expect(screen.getByText("A one-level reply.")).toBeTruthy();
    expect(screen.getAllByText("Report this comment").length).toBe(2);
    expect(screen.getByText("Reply to this comment")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Post a comment" })).toBeTruthy();
    expect(screen.getByText(/signed-in member can report it/i)).toBeTruthy();
    expect(screen.queryByText(/like/i)).toBeNull();
    expect(screen.queryByText(/follower/i)).toBeNull();
  });

  it("lets the signed-in author edit or delete only their own responses", () => {
    render(
      <PerspectiveDiscussion
        contributionId="p1"
        comments={comments}
        ownCommentIds={["c1"]}
        pendingOwnComments={[{ id: "c3", parent_comment_id: null, body: "My note still waiting for review.", created_at: "2026-12-03T00:00:00.000Z", pending: true }]}
        signedIn
        discussionOpen
      />,
    );
    expect(screen.getByText("Your comments awaiting review")).toBeTruthy();
    expect(screen.getAllByText("My note still waiting for review.").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Edit your response").length).toBe(2);
    expect(screen.getAllByText("Delete my response").length).toBe(2);
    expect(screen.getByText("Report this comment")).toBeTruthy();
  });

  it("keeps a closed discussion readable and blocks new replies", () => {
    render(
      <PerspectiveDiscussion
        contributionId="p1"
        comments={comments}
        signedIn
        discussionOpen={false}
      />,
    );
    expect(screen.getByText(/closed further responses/i)).toBeTruthy();
    expect(screen.queryByText("Reply to this comment")).toBeNull();
    expect(screen.queryByText("Post a comment")).toBeNull();
    expect(screen.getByText("A published response for public reading.")).toBeTruthy();
  });
});
