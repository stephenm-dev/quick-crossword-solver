// CACHE and PATHS come from scripts/offline.mjs. Install only on an explicit download.
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        // Keep the previous working edition if a new release cannot be cached.
        for (let i = 0; i < PATHS.length; i += 8) {
          await cache.addAll(
            PATHS.slice(i, i + 8).map(
              (path) =>
                new Request(path, {
                  cache: "reload",
                  credentials: "same-origin",
                }),
            ),
          );
        }
        await self.skipWaiting();
      } catch (error) {
        await caches.delete(CACHE);
        throw error;
      }
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("cluefold-offline-") && key !== CACHE)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    url.origin !== self.location.origin ||
    request.method !== "GET" ||
    request.headers.has("RSC") ||
    url.searchParams.has("_rsc")
  )
    return;
  const path = url.pathname;
  const documentRequest = request.mode === "navigate";
  if (!documentRequest && !PATHS.includes(path)) return;
  event.respondWith(
    (async () => {
      if (documentRequest) {
        try {
          return await fetch(request);
        } catch {
          const page = await caches.match(path, {
            cacheName: CACHE,
            ignoreVary: true,
          });
          return (
            page ||
            new Response(
              '<!doctype html><html lang="en-GB"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline | Quick Crossword Solver</title><body style="font:18px system-ui;max-width:34em;padding:2em;margin:auto"><h1>You’re offline</h1><p>This page needs a connection. Your word tools and puzzles are still available.</p><a href="/tools">Open word tools</a></body></html>',
              { headers: { "Content-Type": "text/html; charset=UTF-8" } },
            )
          );
        }
      }
      const asset = await caches.match(path, {
        cacheName: CACHE,
        ignoreVary: true,
      });
      // A cached response carries its original URL. Preserve the request query
      // for worker bootstrap parameters when reusing the same compiled script.
      if (asset && request.destination === "worker")
        return new Response(asset.body, { headers: asset.headers });
      return asset || fetch(request);
    })(),
  );
});
