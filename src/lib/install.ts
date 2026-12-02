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

/** A phone/tablet (iPhone, iPad, Android), where the app can live on the
 * home screen. Honors the ?platform= override the preview page uses, and
 * falls back to the user agent. Computers return false. */
export function isMobileDevice() {
  const forced = document.documentElement.dataset.platform;
  if (forced === "ios" || forced === "android") return true;
  if (forced === "desktop") return false;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return ios || /Android/i.test(ua);
}

/** On a phone, booking is only allowed from the installed app: so when we're
 * on a phone and not running as the installed app, a booking must send the
 * person to install first. On computers it never blocks. */
export function bookingNeedsInstall() {
  return isMobileDevice() && !isStandalone();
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

/** Where the Share button is on this iPhone/iPad, so the steps (and the
 * arrow) point at the right place:
 *  - "s26": Safari on iOS 26+ (default compact bar): «•••» at the bottom
 *    corner, Share inside it. iOS 26 still reports OS 18_6 in the user
 *    agent, so the Safari version (Version/26) is what tells it apart.
 *  - "s18": older Safari on iPhone: Share in the middle of the bottom bar.
 *  - "top": iPad, or Chrome/Edge/Firefox on iPhone: Share at the top. */
export type IosLayout = "s26" | "s18" | "top";
export function iosLayout(): IosLayout {
  const ua = navigator.userAgent;
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ipad || /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) return "top";
  const v = Number(/Version\/(\d+)/.exec(ua)?.[1] || 0);
  return v >= 26 ? "s26" : "s18";
}
/** Safari's bottom bar is mirrored when the phone itself is in Arabic. */
export const phoneIsRtl = () => /^(ar|he|fa|ur)(-|_|$)/i.test(navigator.language || "");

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
