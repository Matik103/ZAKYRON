/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProposalDetailsView } from "@/components/proposal-details";

vi.mock("@/lib/perspectives/actions", () => ({
  transitionPerspectiveProposal: async () => undefined,
}));

afterEach(() => cleanup());

describe("ProposalDetailsView", () => {
  it("labels a proposal as contributor-submitted and not endorsed", () => {
    render(
      <ProposalDetailsView
        contributionId="p1"
        returnTo="/perspectives/p1"
        details={{
          problem: "Communities need a careful way to compare long-term choices.",
          proposed_approach: "Publish structured proposals and examine them in public discussion.",
          intended_beneficiaries: "People affected by the proposed change.",
          tradeoffs_and_risks: "A public proposal can be mistaken for an institutional recommendation.",
          evidence_references: "Contributor notes a reader can examine.",
          feedback_requested: "What risks should be examined before any trial?",
          lifecycle_status: "researching",
          testing_evidence: null,
        }}
      />,
    );
    expect(screen.getByText("Contributor-submitted proposal")).toBeTruthy();
    expect(screen.getByText(/does not mean ZAKYRON endorses/i)).toBeTruthy();
    expect(screen.getByText("Current stage: Researching")).toBeTruthy();
    expect(screen.queryByText(/like/i)).toBeNull();
  });
});
