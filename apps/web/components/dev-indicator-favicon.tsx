"use client";

import { useEffect } from "react";

const FAVICON = "/apple-touch-icon.png";

function paintDevIndicator() {
  const host = document.querySelector("nextjs-portal");
  const root = host?.shadowRoot;
  if (!root) return;
  if (!root.querySelector("style[data-zakyron-dev-favicon]")) {
    const style = document.createElement("style");
    style.setAttribute("data-zakyron-dev-favicon", "true");
    style.textContent = `
      #next-logo svg,
      [data-nextjs-dev-tools-button="true"] svg { display: none !important; }
      #next-logo,
      [data-nextjs-dev-tools-button="true"] {
        background: #000 url("${FAVICON}") center / 22px 22px no-repeat !important;
      }
    `;
    root.appendChild(style);
  }
  const button = root.querySelector<HTMLButtonElement>("#next-logo, [data-nextjs-dev-tools-button='true']");
  if (!button || button.querySelector("img[data-zakyron-dev-favicon]")) return;
  const img = document.createElement("img");
  img.src = FAVICON;
  img.alt = "";
  img.width = 28;
  img.height = 28;
  img.setAttribute("data-zakyron-dev-favicon", "true");
  img.style.cssText = "width:28px;height:28px;border-radius:999px;display:block;object-fit:contain;background:#000;";
  button.replaceChildren(img);
}

export function DevIndicatorFavicon() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    paintDevIndicator();
    const observer = new MutationObserver(() => paintDevIndicator());
    observer.observe(document.documentElement, { childList: true, subtree: true });
    const observePortal = () => {
      const host = document.querySelector("nextjs-portal");
      if (host?.shadowRoot) observer.observe(host.shadowRoot, { childList: true, subtree: true });
    };
    observePortal();
    let frames = 0;
    let frame = 0;
    const tick = () => {
      paintDevIndicator();
      observePortal();
      frames += 1;
      if (frames < 180) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    const timer = window.setInterval(() => {
      paintDevIndicator();
      observePortal();
    }, 500);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, []);
  return null;
}
