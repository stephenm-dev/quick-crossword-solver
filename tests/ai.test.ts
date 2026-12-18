import assert from "node:assert/strict";
import test from "node:test";
import { createClueService } from "../lib/ai";

test("disabled by default, rejects invalid limits", async () => {
  const disabled = createClueService(async () =>
    assert.fail("unexpected call"),
  );
  assert.deepEqual(await disabled({ clue: "dark" }), []);
  assert.throws(
    () => createClueService(async () => [], { dailyLimit: NaN }),
    RangeError,
  );
});

test("raw input limits apply before normalisation and quota use", async () => {
  const suggest = createClueService(async () => ["BLUE"], { dailyLimit: 1 });
  await assert.rejects(suggest({ clue: "sky".padEnd(201) }), RangeError);
  await assert.rejects(
    suggest({ clue: "sky", pattern: "?".repeat(21) }),
    RangeError,
  );
  await assert.rejects(suggest({ clue: "   " }), RangeError);
  assert.deepEqual(await suggest({ clue: "sky".padEnd(200) }), ["BLUE"]);
});

test("deduplicates concurrent requests and filters malformed or incompatible suggestions", async () => {
  let calls = 0;
  const suggest = createClueService(
    async () => {
      calls++;
      return [
        "black",
        "BLACK",
        null,
        "<html>",
        "bleak",
        "blue",
        "white",
        "12345",
      ];
    },
    { dailyLimit: 1 },
  );
  const input = { clue: " Dark   shade ", pattern: "B _?K" };
  const responses = await Promise.all([
    suggest(input),
    suggest({ clue: "dark shade", pattern: "b???k" }),
  ]);
  assert.deepEqual(responses, [
    ["BLACK", "BLEAK"],
    ["BLACK", "BLEAK"],
  ]);
  assert.deepEqual(await suggest(input), responses[0]);
  await assert.rejects(suggest({ ...input, locale: "en-US" }), /limit/);
  assert.equal(calls, 1);
});

test("enforces quota on failures and stale entries, resets at UTC midnight", async () => {
  let time = 0;
  let calls = 0;
  const suggest = createClueService(
    async () => {
      if (++calls === 1) throw new Error("offline");
      return ["blue"];
    },
    { dailyLimit: 2, now: () => time, ttlMs: 100 },
  );
  const input = { clue: "sky colour" };
  await assert.rejects(suggest({ ...input, pattern: ".*" }), RangeError);
  await assert.rejects(suggest(input), /offline/);
  assert.deepEqual(await suggest(input), ["BLUE"]);
  time = 100;
  await assert.rejects(suggest(input), /limit/);
  time = 86_400_000;
  assert.deepEqual(await suggest(input), ["BLUE"]);
  assert.equal(calls, 3);
});

test("evicts old responses and rejects unexpected provider payloads", async () => {
  let calls = 0;
  const suggest = createClueService(async () => (++calls === 3 ? {} : ["IN"]), {
    dailyLimit: 4,
    cacheSize: 1,
  });
  await suggest({ clue: "inside" });
  await suggest({ clue: "fashionable" });
  await assert.rejects(suggest({ clue: "inside" }), TypeError);
});
