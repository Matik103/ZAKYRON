"use client";

import { useEffect, useRef, useState } from "react";

export function AuthHashSession({ fallback = "/account/sign-in?error=expired" }: { fallback?: string }) {
  const [message, setMessage] = useState("Opening your password form…");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    if (params.get("error") || !accessToken || !refreshToken) {
      if (fallback) window.location.replace(fallback);
      return;
    }

    const next = new URLSearchParams(window.location.search).get("next");
    const body = JSON.stringify({
      access_token: accessToken,
      refresh_token: refreshToken,
      type: params.get("type"),
      next,
    });
    const openSession = () => fetch("/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    void openSession()
      .then(async (response) => (response.status === 503 ? openSession() : response))
      .then(async (response) => {
        const payload = await response.json().catch(() => ({})) as { redirect?: string };
        if (!response.ok || !payload.redirect) {
          setMessage("That link has expired or was already used. Request a new one.");
          window.location.replace(fallback);
          return;
        }
        window.location.replace(payload.redirect);
      })
      .catch(() => {
        setMessage("That link could not be opened. Request a new one.");
        window.location.replace(fallback);
      });
  }, [fallback]);

  return <p className="px-6 py-16 text-sm">{message}</p>;
}

export function AuthHashListener() {
  useEffect(() => {
    const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
    const hasSession = hash.includes("access_token=") && hash.includes("refresh_token=");
    const hasError = hash.includes("error=");
    if (!hasSession && !hasError) return;
    if (window.location.pathname === "/auth/complete") return;
    const next = new URLSearchParams(window.location.search).get("next");
    const complete = new URL("/auth/complete", window.location.origin);
    if (next) complete.searchParams.set("next", next);
    complete.hash = hash;
    window.location.replace(complete.toString());
  }, []);
  return null;
}
