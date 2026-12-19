"use client";

import { useEffect } from "react";

/**
 * Keeps focused form controls inside the visible mobile viewport when the
 * virtual keyboard opens, resizes, or pans the visual viewport. It never
 * remounts a form or rewrites field values.
 */
export function FormViewportGuard() {
  useEffect(() => {
    const viewport = window.visualViewport;
    let frame = 0;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    const syncViewport = () => {
      const keyboardInset = viewport
        ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
        : 0;
      document.documentElement.style.setProperty("--archive-keyboard-inset", `${Math.round(keyboardInset)}px`);
    };

    const revealFocusedControl = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const active = document.activeElement;
        if (!(active instanceof HTMLElement)) return;
        if (!active.matches("input, textarea, select, [contenteditable='true']")) return;
        const rect = active.getBoundingClientRect();
        const top = viewport?.offsetTop ?? 0;
        const bottom = top + (viewport?.height ?? window.innerHeight);
        const margin = 20;
        if (rect.bottom > bottom - margin || rect.top < top + margin) {
          active.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
        }
      });
    };

    const onFocusIn = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLElement)) return;
      if (!event.target.matches("input, textarea, select, [contenteditable='true']")) return;
      syncViewport();
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(revealFocusedControl, 180);
    };
    const onViewportChange = () => {
      syncViewport();
      revealFocusedControl();
    };

    syncViewport();
    document.addEventListener("focusin", onFocusIn);
    viewport?.addEventListener("resize", onViewportChange);
    viewport?.addEventListener("scroll", onViewportChange);
    window.addEventListener("orientationchange", onViewportChange);
    window.addEventListener("resize", onViewportChange);

    return () => {
      document.removeEventListener("focusin", onFocusIn);
      viewport?.removeEventListener("resize", onViewportChange);
      viewport?.removeEventListener("scroll", onViewportChange);
      window.removeEventListener("orientationchange", onViewportChange);
      window.removeEventListener("resize", onViewportChange);
      window.clearTimeout(settleTimer);
      cancelAnimationFrame(frame);
      document.documentElement.style.removeProperty("--archive-keyboard-inset");
    };
  }, []);

  return null;
}
