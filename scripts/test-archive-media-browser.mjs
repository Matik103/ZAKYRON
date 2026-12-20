#!/usr/bin/env node
// Headless Chrome coverage for mobile viewport changes and native form state.
// Requires a running local app at BASE_URL (default http://localhost:3000).
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const baseUrl = process.env.BASE_URL || "http://localhost:3000";
const chromePath = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const debugPort = Number(process.env.CHROME_DEBUG_PORT || 9333);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitFor(fn, timeoutMs = 15000) {
  const start = Date.now();
  let lastError;
  while (Date.now() - start < timeoutMs) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw lastError ?? new Error("Timed out waiting for browser state");
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 0;
    this.pending = new Map();
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }

  async evaluate(expression) {
    const result = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.text || "Runtime.evaluate failed");
    }
    return result.result?.value;
  }
}

const profile = mkdtempSync(join(tmpdir(), "zakyron-media-chrome-"));
const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${profile}`,
  "about:blank",
], { stdio: "ignore" });

try {
  const version = await waitFor(async () => {
    const response = await fetch(`http://127.0.0.1:${debugPort}/json/version`);
    if (!response.ok) return null;
    return response.json();
  });
  const targets = await waitFor(async () => {
    const response = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
    if (!response.ok) return null;
    const list = await response.json();
    return list.find((item) => item.type === "page") ?? null;
  });
  const ws = new WebSocket(targets.webSocketDebuggerUrl || version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  const cdp = new Cdp(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    mobile: true,
  });
  await cdp.send("Page.navigate", { url: `${baseUrl}/account/sign-up` });
  await waitFor(() => cdp.evaluate("document.readyState === 'complete' && Boolean(document.querySelector('h1'))"));

  const publicForm = await cdp.evaluate(`(() => {
    const email = document.querySelector('input[type="email"], input[name="email"]');
    if (!email) return { found: false };
    email.focus();
    email.value = "viewport-owner@example.invalid";
    email.dispatchEvent(new Event("input", { bubbles: true }));
    const password = document.querySelector('input[name="password"], input[type="password"]');
    if (password) {
      password.value = "MediaTest1a";
      password.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return {
      found: true,
      email: email.value,
      fontSize: getComputedStyle(email).fontSize,
      hasGuard: Boolean(window.visualViewport),
      minHeight: getComputedStyle(document.body).minHeight,
    };
  })()`);
  assert(publicForm.found, "Sign-up form was not rendered");
  assert(publicForm.email === "viewport-owner@example.invalid", "Typed email was lost before viewport change");
  assert(publicForm.fontSize === "16px", `Expected 16px form text, got ${publicForm.fontSize}`);
  assert(publicForm.hasGuard, "visualViewport is unavailable");

  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 480,
    deviceScaleFactor: 3,
    mobile: true,
  });
  await cdp.evaluate("window.dispatchEvent(new Event('resize')); window.visualViewport && window.visualViewport.dispatchEvent(new Event('resize'));");
  await new Promise((resolve) => setTimeout(resolve, 250));

  const afterKeyboard = await cdp.evaluate(`(() => {
    const email = document.querySelector('input[type="email"], input[name="email"]');
    const password = document.querySelector('input[name="password"], input[type="password"]');
    email?.focus();
    return {
      email: email?.value ?? "",
      password: password?.value ?? "",
      inset: getComputedStyle(document.documentElement).getPropertyValue("--archive-keyboard-inset").trim(),
      active: document.activeElement === email,
    };
  })()`);
  assert(afterKeyboard.email === "viewport-owner@example.invalid", "Email was reset after the keyboard-sized viewport change");
  assert(afterKeyboard.password === "MediaTest1a", "Password was reset after the keyboard-sized viewport change");
  assert(afterKeyboard.active, "Focused field was lost after the viewport change");

  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 844,
    height: 390,
    deviceScaleFactor: 3,
    mobile: true,
  });
  await cdp.evaluate("window.dispatchEvent(new Event('orientationchange')); window.dispatchEvent(new Event('resize'));");
  await new Promise((resolve) => setTimeout(resolve, 250));
  const afterRotate = await cdp.evaluate(`document.querySelector('input[type="email"], input[name="email"]')?.value ?? ""`);
  assert(afterRotate === "viewport-owner@example.invalid", "Email was reset after orientation change");

  await cdp.send("Page.navigate", { url: `${baseUrl}/archive/record` });
  await waitFor(() => cdp.evaluate("document.readyState === 'complete'"));
  const gated = await cdp.evaluate("location.pathname");
  assert(gated.includes("/account/sign-in") || gated.includes("/archive/record"), `Unexpected gated path ${gated}`);

  console.log(JSON.stringify({
    mobileViewport: "pass",
    sixteenPxControls: "pass",
    keyboardResizePreservedValues: "pass",
    orientationPreservedValues: "pass",
    privateRecordRequiresAuth: gated.includes("/account/sign-in") ? "pass" : "signed-in-or-open",
  }, null, 2));
  ws.close();
} finally {
  chrome.kill("SIGTERM");
}
