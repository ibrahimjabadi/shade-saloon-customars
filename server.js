const express = require("express");
const app = express();
const PORT = process.env.PORT || 3001;

// UNIFIED (2026-12-02): the SHADI SALOON customer app now lives in ONE place
// — the main backend (shadi-saloon-webapp) under /customer-app/, which the
// native iOS/Android shells already open and which holds the single, always-
// current build. This standalone Render service used to serve its own copy
// of the app; keeping two copies meant they silently diverged (one even
// carried a service worker the other didn't), which is exactly the breakage
// we hit. So this service no longer serves the app at all: it 302-redirects
// every request to the backend copy, and it hands out a self-destroying
// service worker so any device still running the OLD cached app here
// unregisters it, clears its caches, and reloads onto the redirect.
//
// Deleting this service entirely would also work, but the old URL
// (shadi-saloon-customer-app.onrender.com) is kept alive as a redirect so
// existing bookmarks, shared links and web-installed PWAs don't break.
const TARGET = "https://shadi-saloon-webapp.onrender.com/customer-app/";

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// A kill-switch service worker. Older visitors to this origin may still have
// the previous caching service worker registered and in control, which can
// serve a stale (now blank) shell and would also swallow the redirect below.
// Because sw.js is served no-store, the browser re-fetches it on the next
// navigation; these new bytes install as an update, and on activate it
// unregisters itself, deletes every cache, and reloads each open page — which
// then has no service worker, hits the server, and follows the redirect.
const KILL_SW = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try { await self.registration.unregister(); } catch (e) {}
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch (e) {}
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const c of clients) { try { c.navigate(c.url); } catch (e) {} }
  })());
});
// Never intercept anything while this worker is briefly alive: pass through.
self.addEventListener('fetch', () => {});
`.trim();

app.get("/sw.js", (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.type("application/javascript").send(KILL_SW);
});

app.get("/health", (req, res) => res.status(200).type("text/plain").send("OK"));

// Everything else → the one canonical app on the backend. The install link
// (/install, /download, or any ?install) opens the install sheet there; any
// other query string is carried over as-is.
app.get("*", (req, res) => {
  const wantsInstall = req.path === "/install" || req.path === "/download" || "install" in req.query;
  const search = req._parsedUrl && req._parsedUrl.search ? req._parsedUrl.search : "";
  res.redirect(302, TARGET + (wantsInstall ? "?install" : search));
});

app.use((err, req, res, next) => {
  console.error("Unhandled request error:", err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: "Internal server error" });
});
process.on("uncaughtException", (err) => {
  console.error("Uncaught exception — restarting process:", err);
  process.exit(1);
});
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection — restarting process:", reason);
  process.exit(1);
});

app.listen(PORT, () => console.log(`SHADI SALOON customer app (redirect → ${TARGET}) running on http://localhost:${PORT}`));
