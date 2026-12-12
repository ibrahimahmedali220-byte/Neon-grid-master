const CACHE_VERSION = "ngm-pwa-v7";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const CORE_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/favicon.ico",
  "/apple-touch-icon.png",
  "/pwa-192x192.png",
  "/pwa-512x512.png",
  "/pwa-maskable-512x512.png",
  "/home-hero-artwork.webp",
  "/avatar-bot.webp",
  "/avatar-player.webp",
  "/audio/relaxing-calm.m4a",
];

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

function shouldBypass(url) {
  if (url.protocol !== "http:" && url.protocol !== "https:") return true;
  if (BYPASS_HOSTS.some((suffix) => url.hostname.endsWith(suffix))) return true;
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/.well-known/") ||
      url.pathname === "/robots.txt" ||
      url.pathname === "/sitemap.xml" ||
      url.pathname === "/sw.js")
  ) {
    return true;
  }
  return false;
}

function isCacheableStaticAsset(url) {
  if (CACHEABLE_EXTERNAL_HOSTS.includes(url.hostname)) return true;
  if (url.origin !== self.location.origin) return false;
  return /\.(?:js|mjs|css|html|json|png|jpg|jpeg|webp|svg|ico|woff|woff2|m4a|mp3|ogg|wav)$/i.test(
    url.pathname
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          CORE_ASSETS.map((asset) =>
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

  // Navigation requests: Network-first with cached app shell offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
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
            (await caches.match(request)) ||
            (await caches.match("/index.html")) ||
            (await caches.match("/"));
          return (
            cached ||
            new Response("Offline — please reconnect to load Tic Tac Toe Vexlyra.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        })
    );
    return;
  }

  // Core game assets (JS, CSS, images, audio, fonts): Stale-while-revalidate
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
          .catch(() => cached);

        return cached || networkPromise;
      })
    );
  }
});
