import assert from "node:assert/strict";
import { test } from "node:test";

const local = { refreshToken: "r" };
const requests = [];
let release;

const area = (store) => ({
  get: async (keys) => Object.fromEntries([keys].flat().filter((key) => key in store).map((key) => [key, store[key]])),
  set: async (values) => Object.assign(store, values),
});

globalThis.chrome = { storage: { local: area(local), session: area({ accessToken: "t", expiresAt: Date.now() + 1e7 }) } };
globalThis.fetch = async (url) => {
  requests.push(new URL(url));
  if (release === undefined) await new Promise((resolve) => { release = resolve; });

  const items = url.includes("/users/@me/lists") ? [{ id: "1", title: "Work" }] : [{ id: "a", updated: "2020-01-01T10:00:00Z" }];

  return { ok: true, json: async () => ({ items }) };
};

const { syncTasks } = await import("../extension/background/sync.js");

test("a request made during a read does not count that read as its answer", async () => {
  const first = syncTasks();

  await new Promise((resolve) => setImmediate(resolve));

  const second = syncTasks();

  release();
  assert.equal(await first, 0);
  assert.ok((await second) > 0);
});

test("the next read asks from Google's newest change, not the computer's clock", async () => {
  requests.length = 0;
  local.sync.triedAt = 0;
  await syncTasks();

  assert.equal(requests.at(-1).searchParams.get("updatedMin"), "2020-01-01T09:58:00.000Z");
});
