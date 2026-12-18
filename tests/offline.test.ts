import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync("scripts/worker.js", "utf8");
const origin = "https://example.test";
const active = "cluefold-offline-old";
const next = "cluefold-offline-new";
const pageHeaders = {
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy": "default-src 'self'",
  "X-Content-Type-Options": "nosniff",
};

function worker(changePage?: (response: Response) => void) {
  const files = new Map<string, Response>();
  const keys = new Set([active, "other"]);
  const downloads: RequestInit[] = [];
  const events = {} as {
    install: (event: { waitUntil: (task: Promise<void>) => void }) => void;
    activate: (event: { waitUntil: (task: Promise<void>) => void }) => void;
    fetch: (event: {
      request: Partial<Request>;
      respondWith: (task: Promise<Response>) => void;
    }) => void;
  };
  runInNewContext(source, {
    CACHE: next,
    PAGES: ["/tools"],
    ASSETS: { "/app.js": "sha256-fixture" },
    URL,
    Response,
    self: {
      location: { origin },
      addEventListener: (name: string, handler: unknown) =>
        Object.assign(events, { [name]: handler }),
      skipWaiting() {},
      clients: { claim() {} },
    },
    caches: {
      open(key: string) {
        keys.add(key);
        return {
          put: (path: string, response: Response) => files.set(path, response),
        };
      },
      keys: () => [...keys],
      delete: (key: string) => keys.delete(key),
      match: (path: string, options: { cacheName: string }) =>
        options.cacheName === next && files.get(path),
    },
    async fetch(url: string, options?: RequestInit) {
      if (!options) throw new Error("Offline");
      downloads.push(options);
      const page = url === origin + "/tools";
      const response = new Response("public", {
        headers: page ? pageHeaders : { "Content-Type": "text/javascript" },
      });
      Object.defineProperty(response, "url", {
        value: url,
        configurable: true,
      });
      if (page) changePage?.(response);
      return response;
    },
  });
  return {
    keys,
    downloads,
    async run(name: "install" | "activate") {
      let task: Promise<void> | undefined;
      events[name]({
        waitUntil: (promise) => {
          task = promise;
        },
      });
      assert.ok(task);
      await task;
    },
    async request(path: string, options: Partial<Request> = {}) {
      let result: Promise<Response> | undefined;
      events.fetch({
        request: {
          url: new URL(path, origin).href,
          headers: new Headers(),
          method: "GET",
          ...options,
        },
        respondWith: (promise) => {
          result = promise;
        },
      });
      return result;
    },
  };
}

test("offline installation pins static files and only replaces the previous cache on activation", async () => {
  const sw = worker();
  await sw.run("install");
  assert.ok(sw.keys.has(active));
  assert.equal(sw.downloads.length, 2);
  for (const options of sw.downloads) {
    assert.equal(options.mode, "same-origin");
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    assert.equal(options.referrerPolicy, "no-referrer");
  }
  assert.equal(sw.downloads[1].integrity, "sha256-fixture");
  await sw.run("activate");
  assert.deepEqual(sw.keys, new Set([next, "other"]));
});

test("an unexpected page aborts only the new offline download", async () => {
  const changes: ((response: Response) => void)[] = [
    (r) => Object.defineProperty(r, "redirected", { value: true }),
    (r) => Object.defineProperty(r, "url", { value: origin + "/other" }),
    (r) => Object.defineProperty(r, "status", { value: 404 }),
    (r) => r.headers.set("Content-Type", "text/x-component"),
    (r) => r.headers.set("Cache-Control", "no-store"),
    (r) => r.headers.set("Cache-Control", "private, max-age=60"),
    (r) => r.headers.set("Vary", "Accept-Encoding, Cookie"),
    (r) => r.headers.delete("Content-Security-Policy"),
    (r) => r.headers.delete("X-Content-Type-Options"),
  ];
  for (const change of changes) {
    const sw = worker(change);
    await assert.rejects(sw.run("install"), /Unexpected response/);
    assert.deepEqual(sw.keys, new Set([active, "other"]));
  }
});

test("offline navigation preserves security headers and stays separate from asset requests", async () => {
  const sw = worker();
  await sw.run("install");
  const saved = await sw.request("/tools", { mode: "navigate" });
  for (const [key, value] of Object.entries(pageHeaders)) {
    assert.equal(saved?.headers.get(key), value);
  }
  const fallback = await sw.request("/other", { mode: "navigate" });
  assert.equal(fallback?.status, 503);
  assert.match(
    fallback?.headers.get("Content-Security-Policy") ?? "",
    /default-src 'none'/,
  );
  assert.equal((await sw.request("/app.js"))?.status, 200);
  assert.equal(await sw.request("/tools"), undefined);
  assert.equal(await sw.request("/app.js?_rsc=1"), undefined);
  assert.equal(await sw.request("https://other.test/app.js"), undefined);
  assert.equal(await sw.request("/app.js", { method: "POST" }), undefined);
  for (const key of ["Authorization", "Range", "RSC"]) {
    assert.equal(
      await sw.request("/app.js", { headers: new Headers({ [key]: "1" }) }),
      undefined,
    );
  }
});
