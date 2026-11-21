// "Install the app" support for the share link (…/customer-app/?install).
// Chrome/Edge (Android and computers) hand us an install prompt we can open
// from a button; iPhone has no such thing, so we show the Share → «إضافة إلى
// الشاشة الرئيسية» steps instead. The prompt can fire before React mounts,
// so it is caught here at startup.

interface PromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: PromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

export function initInstall() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as PromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installedNow = true;
    emit();
  });
}

let installedNow = false;
export const onInstallChange = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const canPrompt = () => !!deferred;
export const justInstalled = () => installedNow;

export function isStandalone() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export type InstallKind = "prompt" | "ios" | "inapp" | "menu";
export function installKind(): InstallKind {
  const ua = navigator.userAgent;
  if (/FBAN|FBAV|Instagram|Snapchat|TikTok|musical_ly|Line\//i.test(ua)) return "inapp";
  if (deferred) return "prompt";
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return "ios";
  return "menu";
}

/** Opens the browser's install window; true when the person accepted. */
export async function promptInstall() {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  await e.prompt();
  const { outcome } = await e.userChoice;
  emit();
  return outcome === "accepted";
}

/** True when the page was opened from the install link (?install). */
export function wantsInstall() {
  return new URLSearchParams(location.search).has("install");
}
/** Drop ?install from the address so a reload doesn't reopen the sheet. */
export function clearInstallParam() {
  const u = new URL(location.href);
  if (!u.searchParams.has("install")) return;
  u.searchParams.delete("install");
  history.replaceState(history.state, "", u.pathname + u.search + u.hash);
}
