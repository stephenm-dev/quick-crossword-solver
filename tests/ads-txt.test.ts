import assert from "node:assert/strict";
import test from "node:test";
import { tsImport } from "tsx/esm/api";

// Each import reads a fresh set of public build settings.
async function getAdsTxt() {
  const route: typeof import("../app/ads.txt/route") = await tsImport(
    "../app/ads.txt/route.ts",
    import.meta.url,
  );
  return route.GET();
}

test("ads.txt uses the verified publisher without enabling live ads", async () => {
  for (const key of Object.keys(process.env)) {
    if (key.startsWith("NEXT_PUBLIC_ADSENSE_")) delete process.env[key];
  }
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT = "ca-pub-1234567890123456";
  const { adsenseAccount, adsEnabled } = await import("../lib/advertising");
  assert.equal(adsenseAccount, "ca-pub-1234567890123456");
  assert.equal(adsEnabled, false);

  const response = await getAdsTxt();
  assert.equal(response.status, 200);
  assert.equal(
    response.headers.get("content-type"),
    "text/plain; charset=utf-8",
  );
  assert.equal(
    await response.text(),
    "google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n",
  );
});

test("ads.txt exposes no seller for missing or malformed publisher IDs", async () => {
  for (const id of [
    "",
    "pub-1234567890123456",
    "ca-pub-123456789012345",
    "ca-pub-1234567890123456\nother.example, 1, DIRECT",
  ]) {
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT = id;
    const response = await getAdsTxt();
    assert.equal(response.status, 404);
    assert.equal(await response.text(), "");
  }
});
