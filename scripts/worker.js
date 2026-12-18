// CACHE, PAGES and ASSETS come from scripts/offline.mjs.
const types = {
  js: ["application/javascript", "text/javascript"],
  css: ["text/css"],
  woff2: ["font/woff2", "application/font-woff2"],
  json: ["application/json"],
  gz: ["application/gzip", "application/x-gzip", "application/octet-stream"],
  txt: ["text/plain"],
  png: ["image/png"],
  webmanifest: ["application/manifest+json", "application/json"],
  svg: ["image/svg+xml"],
  ico: ["image/x-icon", "image/vnd.microsoft.icon"],
};

async function download(cache, path) {
  const page = PAGES.includes(path);
  const url = new URL(path, self.location.origin);
  const response = await fetch(url.href, {
    cache: "reload",
    credentials: "omit",
    mode: "same-origin",
    redirect: "error",
    referrerPolicy: "no-referrer",
    integrity: ASSETS[path] || "",
  });
  const headers = response.headers;
  const mime = headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  const expected = page ? ["text/html"] : types[path.split(".").pop()];
  if (
    response.status !== 200 ||
    response.redirected ||
    response.url !== url.href ||
    !expected?.includes(mime) ||
    /\b(no-store|private)\b/i.test(headers.get("cache-control")) ||
    /(^|,)\s*(\*|cookie|authorization)\s*(,|$)/i.test(headers.get("vary")) ||
    (page &&
      (!headers.get("content-security-policy") ||
        headers.get("x-content-type-options") !== "nosniff"))
  )
    throw new Error("Unexpected response for offline file " + path);
  // Store the original response, including the page's security headers.
  await cache.put(path, response);
}

self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const paths = [...PAGES, ...Object.keys(ASSETS)];
      const cache = await caches.open(CACHE);
      try {
        // Finish pending writes before removing a failed download.
        for (let i = 0; i < paths.length; i += 8) {
          const batch = await Promise.allSettled(
            paths.slice(i, i + 8).map((path) => download(cache, path)),
          );
          const failed = batch.find((item) => item.status === "rejected");
          if (failed) throw failed.reason;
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
    request.headers.has("Authorization") ||
    request.headers.has("Range") ||
    request.headers.has("RSC") ||
    url.searchParams.has("_rsc")
  )
    return;
  const path = url.pathname;
  const documentRequest = request.mode === "navigate";
  if (!documentRequest && !Object.hasOwn(ASSETS, path)) return;
  event.respondWith(
    (async () => {
      if (documentRequest) {
        try {
          return await fetch(request);
        } catch {
          const page =
            PAGES.includes(path) &&
            (await caches.match(path, { cacheName: CACHE }));
          return (
            page ||
            new Response(
              '<!doctype html><html lang="en-GB"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline | Quick Crossword Solver</title><body><h1>You’re offline</h1><p>This page needs a connection. Your word tools and puzzles are still available.</p><a href="/tools">Open word tools</a></body></html>',
              {
                status: 503,
                headers: {
                  "Content-Type": "text/html; charset=UTF-8",
                  "Cache-Control": "no-store",
                  "Content-Security-Policy":
                    "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
                  "X-Content-Type-Options": "nosniff",
                  "X-Frame-Options": "DENY",
                  "Referrer-Policy": "no-referrer",
                },
              },
            )
          );
        }
      }
      const asset = await caches.match(path, { cacheName: CACHE });
      // A cached response carries its original URL. Preserve the request query
      // for worker bootstrap parameters when reusing the same compiled script.
      if (asset && request.destination === "worker")
        return new Response(asset.body, { headers: asset.headers });
      return asset || fetch(request);
    })(),
  );
});
