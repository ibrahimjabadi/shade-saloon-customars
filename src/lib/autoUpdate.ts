// Keep the running app current without the person closing and reopening it.
//
// There is no service worker, so a tab/PWA that is already open keeps its
// loaded JS in memory until a full navigation — which is why a fresh deploy
// didn't show up after merely switching back to the app. This watches for a
// new deploy and reloads to pick it up, but never mid-booking.
//
// How it knows a new build shipped: Vite names the entry bundle after its
// content (app-build/index-<hash>.js), so index.html points at a different
// filename after every deploy. We remember the bundle this page loaded, then
// re-fetch index.html (served no-cache) and compare. A different entry means
// a newer build is live.
//
// When it reloads: only when the app is in the foreground and no full-screen
// flow (booking, reschedule, review) is open, so a refresh never interrupts
// someone picking a time or confirming. The common case — the person leaves
// the app and comes back — is caught on the visibility/focus change.
import { useApp } from "../store/app";

const CHECK_MS = 60_000;

function currentBundle(): string | null {
  const s = document.querySelector('script[type="module"][src*="app-build/index-"]') as HTMLScriptElement | null;
  return s ? (s.src.match(/app-build\/index-[\w-]+\.js/) || [null])[0] : null;
}

export function initAutoUpdate() {
  const current = currentBundle();
  if (!current) return; // dev server or an unexpected shell: nothing to compare against
  let pending = false;

  async function check() {
    try {
      const html = await fetch(location.origin + import.meta.env.BASE_URL, { cache: "no-store" }).then((r) => r.text());
      const m = html.match(/app-build\/index-[\w-]+\.js/);
      if (m && m[0] !== current) pending = true;
    } catch {
      /* offline or a transient error: try again next tick */
    }
  }
  function reloadIfReady() {
    if (pending && document.visibilityState === "visible" && !useApp.getState().flow) location.reload();
  }

  void check();
  setInterval(check, CHECK_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void check().then(reloadIfReady);
  });
  window.addEventListener("focus", () => void check().then(reloadIfReady));
  // A booking just closed — now it's safe to pick up a pending update.
  useApp.subscribe((s, p) => {
    if (p.flow && !s.flow) reloadIfReady();
  });
}
