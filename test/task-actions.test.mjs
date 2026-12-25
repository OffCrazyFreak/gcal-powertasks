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
// What Google reports back when read.
let remote = [];
let isOffline = false;

// Times the tool server holds, by task.
let times = {};

globalThis.fetch = async (url, { method = "GET", body } = {}) => {
  if (url.includes("tasksmcp")) {
    const found = remote.map(({ id }) => ({ id, link: `https://tasks.google.com/task/w${id}`, ...(times[id] && { scheduledTime: times[id] }) }));

    return { ok: true, status: 200, text: async () => JSON.stringify({ result: { structuredContent: { tasks: found } } }) };
  }
  if (method === "GET") {
    const items = url.includes("/users/@me/lists") ? [{ id: "1", title: "Work" }] : remote;

    return { ok: !isOffline, status: isOffline ? 500 : 200, json: async () => ({ items }) };
  }
  writes.push([method, new URL(url).pathname.split("/").at(-1), body && JSON.parse(body)]);

  return { ok: true, status: 200, json: async () => ({}) };
};

const { changeTasks, undoChanges } = await import("../extension/background/task-actions.js");
const onGoogle = (days) => Object.entries(days).map(([id, due]) => ({ id, title: tasks[id].title, ...(due && { due: `${due}T00:00:00.000Z` }), webViewLink: `https://tasks.google.com/task/w${id}` }));

test("giving an undated task a day can be undone, unless it was changed again", async () => {
  await changeTasks({ ids: ["a", "b"], action: "date", value: "2026-12-26" });
  assert.equal(session.lastChange.text, "2 tasks moved to another day");

  writes.length = 0;
  const undo = session.lastChange.undo;

  assert.deepEqual(undo.map(({ id, value, expect }) => [id, value, expect]), [["a", "", "2026-12-26"], ["b", "", "2026-12-26"]]);

  isOffline = true;
  local.sync = {};
  await undoChanges(session.lastChange);
  assert.equal(session.lastChange.undo.length, 2);

  isOffline = false;
  remote = onGoogle({ a: "2026-12-26", b: "2026-12-30" });
  local.sync = {};
  await undoChanges({ batch: "another view's" });
  assert.deepEqual(writes, []);
  await undoChanges(session.lastChange);

  assert.deepEqual(writes, [["PATCH", "a", { due: null }]]);
});

test("a deleted task leaves nothing to undo", async () => {
  local.tasks = { ...tasks };
  await changeTasks({ ids: ["a"], action: "delete" });

  assert.deepEqual(session.lastChange.undo, []);
});

test("a task given a time since keeps its day when the change is undone", async () => {
  local.tasks = { ...tasks };
  await changeTasks({ ids: ["a"], action: "date", value: "2026-12-26" });
  remote = onGoogle({ a: "2026-12-26" });
  times = { a: "09:00:00" };
  local.sync = {};
  writes.length = 0;
  await undoChanges(session.lastChange);

  assert.deepEqual(writes, []);
  assert.match(session.lastChange.text, /has a time now/);
});
