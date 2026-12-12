const CACHE_VERSION = "/*__CACHE_VERSION__*/ngm-pwa-v8";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const CORE_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/favicon.ico",
  "/icon.svg",
  "/apple-touch-icon.png",
  "/pwa-192x192.png",
  "/pwa-512x512.png",
  "/pwa-maskable-512x512.png",
  "/home-hero-artwork.webp",
  "/avatar-bot.webp",
  "/avatar-player.webp",
  "/audio/relaxing-calm.m4a",
];

// Populated automatically at production build time with all Vite hashed JS/CSS/font/image assets
const BUILD_ASSETS = /*__PRECACHE_MANIFEST__*/ [];

const PRECACHE_ASSETS = Array.from(new Set([...CORE_ASSETS, ...BUILD_ASSETS]));

const BYPASS_HOSTS = [
  ".supabase.co",
  ".supabase.in",
  "googletagmanager.com",
  "google-analytics.com",
];

const CACHEABLE_EXTERNAL_HOSTS = [
  "fonts.googleapis.com",
  "fonts.gstatic.com",
];

const OFFLINE_FALLBACK_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Tic Tac Toe Vexlyra</title>
  <style>
    html, body { background-color: #090a0f !important; color: #ffffff; min-height: 100vh; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; text-align: center; }
    .card { max-width: 320px; padding: 24px; border-radius: 20px; background: rgba(13, 20, 38, 0.92); border: 1px solid rgba(34, 211, 238, 0.55); box-shadow: 0 0 24px rgba(34, 211, 238, 0.25); }
    h1 { margin: 0 0 8px; font-size: 20px; color: #67e8f9; letter-spacing: 0.06em; }
    p { margin: 0 0 18px; font-size: 14px; color: #cbd5e1; line-height: 1.5; }
    button { background: linear-gradient(180deg, #22d3ee, #0284c7); color: #ffffff; border: 0; border-radius: 999px; padding: 10px 24px; font-weight: 700; font-size: 14px; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>TIC TAC TOE VEXLYRA</h1>
    <p>Reconnecting to the network. Tap retry to resume your game.</p>
    <button onclick="window.location.reload()">Retry</button>
  </div>
</body>
</html>`;

function shouldBypass(url) {
  if (url.protocol !== "http:" && url.protocol !== "https:") return true;
  if (BYPASS_HOSTS.some((suffix) => url.hostname.endsWith(suffix))) return true;
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/.well-known/") ||
      url.pathname === "/robots.txt" ||
      url.pathname === "/sitemap.xml" ||
      url.pathname === "/version.json" ||
      url.pathname === "/sw.js")
  ) {
    return true;
  }
  return false;
}

function isImmutableBuildAsset(url) {
  return (
    url.origin === self.location.origin &&
    url.pathname.startsWith("/assets/") &&
    /\.(?:js|mjs|css|woff|woff2|png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname)
  );
}

function isCacheableStaticAsset(url) {
  if (CACHEABLE_EXTERNAL_HOSTS.includes(url.hostname)) return true;
  if (url.origin !== self.location.origin) return false;
  return /\.(?:js|mjs|css|html|json|png|jpg|jpeg|webp|svg|ico|woff|woff2|m4a|mp3|ogg|wav)$/i.test(
    url.pathname
  );
}

function fetchWithTimeout(request, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Network timeout")), timeoutMs);
    fetch(request)
      .then((response) => {
        clearTimeout(timer);
        resolve(response);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_ASSETS.map((asset) =>
            cache.add(new Request(asset, { cache: "reload" }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.headers.has("range")) return;

  const url = new URL(request.url);
  if (shouldBypass(url)) return;

  // 1. Navigation requests: Network-first with 2.5s timeout -> cached app shell fallback (never white screen)
  if (request.mode === "navigate") {
    event.respondWith(
      fetchWithTimeout(request, 2500)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const copy = response.clone();
            caches
              .open(STATIC_CACHE)
              .then((cache) => cache.put("/index.html", copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match(request, { ignoreSearch: true })) ||
            (await caches.match("/index.html")) ||
            (await caches.match("/"));
          return (
            cached ||
            new Response(OFFLINE_FALLBACK_HTML, {
              status: 200,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            })
          );
        })
    );
    return;
  }

  // 2. Hashed Vite assets & Google Fonts: Cache-first for instant offline/reconnect loading
  if (isImmutableBuildAsset(url) || CACHEABLE_EXTERNAL_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.match(request).then(async (cached) => {
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (
            response &&
            (response.status === 200 || response.type === "opaque")
          ) {
            const copy = response.clone();
            caches
              .open(RUNTIME_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch(() => {});
          }
          return response;
        } catch {
          return new Response("", { status: 503, statusText: "Offline" });
        }
      })
    );
    return;
  }

  // 3. Other local static assets (images, audio, icons, manifest): Stale-while-revalidate with safe fallback
  if (isCacheableStaticAsset(url)) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached =
          (await cache.match(request)) || (await caches.match(request));
        const networkPromise = fetch(request)
          .then((response) => {
            if (
              response &&
              response.status === 200 &&
              (response.type === "basic" || response.type === "cors")
            ) {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => cached || new Response("", { status: 503, statusText: "Offline" }));

        return cached || networkPromise;
      })
    );
  }
});
