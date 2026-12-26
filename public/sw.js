/*
 * The service worker keeps the app usable without a connection.
 *
 * Screens: every app screen you open is saved, newest first from the network,
 * and served from the saved copy when there is no network. That is how the Add
 * screen opens offline. Expenses logged offline wait in the page's own storage
 * (lib/offline-queue.ts), not here, and are sent once the app is back online.
 *
 * Build files under /_next/static never change once published, so they are
 * served from the saved copy first.
 *
 * Signing out clears every saved screen, so the phone keeps no figures.
 */

const VERSION = "v4";
const PAGES = `pages-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const MAX_ASSETS = 400;

// The app lives under /app. The public pages around it need the network.
const APP = "/app";
// The screens worth keeping. Detail, share and setup screens need the network.
const APP_PAGES = new Set([APP, `${APP}/overview`, `${APP}/expenses`, `${APP}/trip`, `${APP}/vouchers`, `${APP}/deposits`]);
// Screens that only show to someone signed out.
const SIGNED_OUT_PAGES = new Set([`${APP}/login`, `${APP}/signup`]);
const STATIC_FILES = new Set([
  "/manifest.webmanifest",
  "/favicon.ico",
  "/icon-maskable-512.png",
  "/logo.png",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-icon.png",
  "/nomadwealth-mark.png",
]);

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGES, ASSETS]);
      for (const name of await caches.keys()) {
        if (!keep.has(name)) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "warm" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    (async () => {
      for (const path of data.urls) {
        if (typeof path !== "string" || !APP_PAGES.has(path)) continue;
        try {
          const response = await fetch(path, { credentials: "same-origin", cache: "no-store" });
          await savePage(path, response);
        } catch {
          // Offline right now. The next visit tries again.
        }
      }
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (SIGNED_OUT_PAGES.has(url.pathname)) {
    // The sign in screen only shows to someone signed out: forget the saved screens.
    event.respondWith(
      fetch(request).then((response) => {
        if (response.ok) caches.delete(PAGES);
        return response;
      }),
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    if (url.pathname !== APP && !url.pathname.startsWith(`${APP}/`)) return;
    event.respondWith(navigate(event, url));
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (STATIC_FILES.has(url.pathname)) {
    event.respondWith(staleWhileRevalidate(event, request));
  }
  // Everything else, such as the data for moving between screens, goes to the network.
  // When that fails offline, Next.js loads the screen in full and lands in navigate().
});

async function navigate(event, url) {
  try {
    const response = await fetch(event.request);
    if (url.search === "" && APP_PAGES.has(url.pathname)) {
      event.waitUntil(savePage(url.pathname, response.clone()));
    }
    return response;
  } catch {
    const cache = await caches.open(PAGES);
    // Next.js varies its answers on router headers that a saved page was not fetched with.
    const options = { ignoreVary: true };
    const saved = APP_PAGES.has(url.pathname) ? await cache.match(url.pathname, options) : undefined;
    return saved || offlinePage(Boolean(await cache.match(APP, options)));
  }
}

/** Keeps a screen and the build files it loads, so it can start without a network. */
async function savePage(path, response) {
  // A redirect means signed out or not set up yet: nothing worth keeping.
  if (!response.ok || response.redirected || response.type !== "basic") return;
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) return;

  const html = await response.clone().text();
  const pages = await caches.open(PAGES);
  await pages.put(path, response);

  const assets = await caches.open(ASSETS);
  const files = new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || []);
  for (const file of files) {
    if (await assets.match(file)) continue;
    try {
      const asset = await fetch(file);
      if (asset.ok) await assets.put(file, asset);
    } catch {
      // It is fetched again on the next visit.
    }
  }
  await trim(assets);
}

async function cacheFirst(request) {
  const assets = await caches.open(ASSETS);
  const saved = await assets.match(request, { ignoreSearch: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) await assets.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(event, request) {
  const assets = await caches.open(ASSETS);
  const saved = await assets.match(request);
  const fresh = fetch(request)
    .then(async (response) => {
      if (response.ok) await assets.put(request, response.clone());
      return response;
    })
    .catch(() => saved || Response.error());
  if (saved) {
    event.waitUntil(fresh);
    return saved;
  }
  return fresh;
}

/** Old builds leave files behind. The oldest go first. */
async function trim(cache) {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_ASSETS))) {
    await cache.delete(key);
  }
}

function offlinePage(canAdd) {
  const link = canAdd
    ? `<p><a href="${APP}">Add an expense</a>. It is kept on this phone and synced when you are back online.</p>`
    : "<p>Open the app once while online so it can work offline next time.</p>";
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Offline</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; box-sizing: border-box;
         font: 16px/1.5 system-ui, sans-serif; background: #f6f6f5; color: #0a0a0a; text-align: center; }
  @media (prefers-color-scheme: dark) { body { background: #000; color: #f2f2f0; } }
  h1 { font-size: 24px; margin: 0 0 8px; }
  a { color: inherit; font-weight: 600; }
</style>
</head>
<body>
<main>
<h1>You are offline</h1>
<p>This screen needs a connection.</p>
${link}
</main>
</body>
</html>`;
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}
