"use client";

import { useEffect } from "react";
import { STALE_ACTION_RELOAD_KEY, isStaleServerAction, recoverStaleServerAction } from "@/lib/stale-server-action";

export function DeploymentRecovery() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if (isStaleServerAction(event.error) || isStaleServerAction(event.message)) recoverStaleServerAction();
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      if (isStaleServerAction(event.reason)) recoverStaleServerAction();
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    const timer = window.setTimeout(() => {
      try {
        window.sessionStorage.removeItem(STALE_ACTION_RELOAD_KEY);
      } catch {
        // A blocked session store does not affect the page.
      }
    }, 15_000);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
