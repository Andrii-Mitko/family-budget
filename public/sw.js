const CACHE_NAME = "family-budget-v3";
const OFFLINE_URL = "/offline";
const NAVIGATION_TIMEOUT = 10_000;

const isStaticAsset = (url) => url.pathname.startsWith("/_next/static/");

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      const response = await fetch(
        new Request(OFFLINE_URL, { cache: "reload" }),
      );
      await cache.put(OFFLINE_URL, response.clone());

      // Підтягуємо стилі й скрипти, які потрібні офлайн-сторінці
      const html = await response.text();
      const assets = new Set(
        [...html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)].map(([url]) => url),
      );

      await Promise.all(
        [...assets].map((asset) => cache.add(asset).catch(() => undefined)),
      );

      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(
            (key) => key.startsWith("family-budget-") && key !== CACHE_NAME,
          )
          .map((key) => caches.delete(key)),
      );

      await self.clients.claim();
    })(),
  );
});

// Файли з хешем у назві не змінюються, тому кеш першим
async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  if (cached) {
    return cached;
  }

  const response = await fetch(request);

  if (response.ok) {
    cache.put(request, response.clone());
  }

  return response;
}

// Сторінки з даними не кешуємо: лише запасний екран без мережі
async function networkWithOfflineFallback(request) {
  try {
    return await fetch(request, {
      signal: AbortSignal.timeout(NAVIGATION_TIMEOUT),
    });
  } catch {
    const cache = await caches.open(CACHE_NAME);

    return (
      (await cache.match(OFFLINE_URL)) ||
      new Response("Немає підключення до інтернету", {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    );
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkWithOfflineFallback(request));
  }
});
