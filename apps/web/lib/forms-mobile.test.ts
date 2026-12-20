import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const guard = readFileSync(join(root, "components/form-viewport-guard.tsx"), "utf8");
const css = readFileSync(join(root, "app/globals.css"), "utf8");
const layout = readFileSync(join(root, "app/layout.tsx"), "utf8");

describe("mobile form viewport resilience", () => {
  it("keeps focused controls visible as the visual viewport changes", () => {
    expect(guard).toContain("window.visualViewport");
    expect(guard).toContain('addEventListener("resize"');
    expect(guard).toContain('addEventListener("scroll"');
    expect(guard).toContain('active.scrollIntoView({ block: "nearest"');
    expect(layout).toContain("<FormViewportGuard />");
  });

  it("avoids iOS input zoom and reserves scroll space around the keyboard", () => {
    expect(css).toContain("font-size: 16px");
    expect(css).toContain('input:not([type="checkbox"]):not([type="radio"])');
    expect(css).toContain("scroll-padding-bottom:");
    expect(css).toContain("--archive-keyboard-inset");
    expect(css).toContain("min-height: 100dvh");
    expect(css).toContain("env(safe-area-inset-bottom)");
  });
});
