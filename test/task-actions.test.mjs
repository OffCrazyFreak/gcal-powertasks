import assert from "node:assert/strict";
import { test } from "node:test";

const tasks = { a: { list: "1", title: "Open", due: "", done: false, webId: "wa" }, b: { list: "1", title: "Other", due: "", done: false, webId: "wb" } };
const local = { refreshToken: "r", tasks, lists: [], sync: {} };
const session = { accessToken: "t", expiresAt: Date.now() + 1e7 };
const writes = [];

const area = (store) => ({
  get: async (keys) => Object.fromEntries([keys].flat().filter((key) => key in store).map((key) => [key, store[key]])),
  set: async (values) => Object.assign(store, values),
  remove: async (keys) => { for (const key of [keys].flat()) delete store[key]; },
});

globalThis.chrome = { storage: { local: area(local), session: area(session) } };
globalThis.fetch = async (url, { method = "GET", body } = {}) => {
  // Reads fail, so the saved copies stay as set below.
  if (method === "GET") return { ok: false, status: 500 };
  writes.push([method, new URL(url).pathname.split("/").at(-1), body && JSON.parse(body)]);

  return { ok: true, status: 200, json: async () => ({}) };
};

const { changeTasks, undoChanges } = await import("../extension/background/task-actions.js");
// The reads are not under test, so what Google would report back is set by hand.
const nowReads = (patch) => { for (const id of Object.keys(patch)) local.tasks = { ...tasks, ...local.tasks, [id]: { ...tasks[id], ...patch[id] } }; };

test("giving an undated task a day can be undone, unless it was changed again", async () => {
  await changeTasks({ ids: ["a", "b"], action: "date", value: "2026-12-26" });
  assert.equal(session.lastChange.text, "2 tasks moved to another day");

  local.sync = {};
  writes.length = 0;
  const undo = session.lastChange.undo;

  assert.deepEqual(undo.map(({ id, value, expect }) => [id, value, expect]), [["a", "", "2026-12-26"], ["b", "", "2026-12-26"]]);
  nowReads({ a: { due: "2026-12-26" }, b: { due: "2026-12-30" } });
  await undoChanges();

  assert.deepEqual(writes, [["PATCH", "a", { due: null }]]);
});

test("a deleted task leaves nothing to undo", async () => {
  nowReads({ a: {} });
  await changeTasks({ ids: ["a"], action: "delete" });

  assert.deepEqual(session.lastChange.undo, []);
});
