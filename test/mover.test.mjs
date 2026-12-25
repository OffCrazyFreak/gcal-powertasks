import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { moveIfDue, moveNow, undoMove } from "../extension/background/mover.js";
import { syncTasks } from "../extension/background/sync.js";
import { dayKey, shiftDay } from "../extension/shared/dates.js";

const today = dayKey(new Date());
const yesterday = shiftDay(today, -1);
const listId = Buffer.from("abc").toString("base64url");
let store;
let tasks;
let isTimeLost;
let failing;
let isAnswerLost;
let isRevokedMidRun;
let session;
// Google's public API answers only when a test needs the read after a move.
let publicTasks;

function area(data) {
  return {
    get: async (keys) => Object.fromEntries([keys].flat().filter((key) => key in data).map((key) => [key, structuredClone(data[key])])),
    set: async (values) => Object.assign(data, structuredClone(values)),
    remove: async (keys) => [keys].flat().forEach((key) => delete data[key]),
  };
}

function answer(name, args) {
  if (name === "list_task_lists") return { taskLists: [{ id: "abc", title: "Work" }] };
  if (name === "list_tasks") {
    const { startDate, endDate } = args.filter.timeFilter;

    return { tasks: startDate ? tasks.filter((task) => task.scheduledDate >= startDate && task.scheduledDate <= endDate) : [] };
  }

  const task = tasks.find(({ id }) => id === args.taskId);

  if (failing === task.id || failing === "all") return null;
  if (name === "update_task") {
    // A restarted repeat comes back under a new id.
    if (args.updateSeries) Object.assign(task, { id: `${task.id}+`, link: `${task.link}x` });
    task.scheduledDate = args.scheduledDate;
    if (args.deadlineDate) task.deadlineDate = args.deadlineDate;
    if (isTimeLost) delete task.scheduledTime;
    if (isAnswerLost) return null;
    if (isRevokedMidRun) session.expiresAt = 0;
  }

  return { ...task };
}

globalThis.fetch = async (url, options) => {
  if (String(url).includes("/token")) return Response.json({ error: "invalid_grant" }, { status: 400 });
  if (publicTasks && String(url).includes("/users/@me/lists")) return Response.json({ items: [{ id: listId, title: "Work" }] });
  if (publicTasks && String(url).includes("/lists/")) return Response.json({ items: tasks.map(({ id, title, link }) => ({ id: `rest-${id}`, title, webViewLink: link })) });
  if (!String(url).includes("mcp")) throw new Error("offline");

  const { name, arguments: args } = JSON.parse(options.body).params;
  const data = answer(name, args);
  const result = data ? { structuredContent: data } : { isError: true, content: [{ text: "gone" }] };

  return { ok: true, status: 200, text: async () => JSON.stringify({ result }) };
};

beforeEach(() => {
  isTimeLost = false;
  failing = "";
  isAnswerLost = false;
  isRevokedMidRun = false;
  publicTasks = false;
  session = { accessToken: "t", expiresAt: Date.now() + 100000 };
  tasks = ["a", "b"].map((id) => ({ id, taskListId: "abc", title: id, scheduledDate: yesterday, link: `https://x/task/${id}` }));
  store = {
    lists: [{ id: listId, title: "Work" }], refreshToken: "r", settings: { autoMove: true },
    sync: { fullAt: Date.now(), triedAt: Date.now() },
  };
  globalThis.chrome = {
    storage: { local: area(store), session: area(session) },
  };
});

test("Undo covers two runs on one day and puts the tasks back", async () => {
  const [first, second] = tasks;

  tasks = [first];
  await moveNow();
  tasks = [first, second];
  await moveNow();
  assert.deepEqual(store.lastMove.moves.map(({ id }) => id), ["a", "b"]);

  await undoMove();
  assert.deepEqual(tasks.map((task) => task.scheduledDate), [yesterday, yesterday]);
  assert.equal(store.lastMove, null);
});

test("one task that fails does not block Undo for the others", async () => {
  failing = "b";
  await assert.rejects(moveNow(), /gone/);
  assert.deepEqual(store.lastMove.moves.map(({ id }) => id), ["a", "b"]);

  failing = "a";
  await undoMove();
  assert.deepEqual(store.lastMove.moves.map(({ id }) => id), ["a"]);
  assert.match(store.moveError, /could not be put back/);
});

test("one refused task does not hold back the others", async () => {
  failing = "a";
  await assert.rejects(moveIfDue(), /did not move. a: gone/);

  assert.equal(tasks[1].scheduledDate, today);
  assert.equal(store.autoDay, undefined);

  tasks.push({ ...tasks[1], id: "c", scheduledDate: yesterday });
  await assert.rejects(moveIfDue(), /gone/);
  tasks.push({ ...tasks[1], id: "d", scheduledDate: yesterday });
  await assert.rejects(moveIfDue(), /gone/);
  assert.equal(store.autoDay, today);
});

test("a lost time stops the run and switches daily moving off", async () => {
  tasks[0].scheduledTime = "06:00:00";
  isTimeLost = true;

  await assert.rejects(moveIfDue(), /06:00/);
  assert.equal(store.settings.autoMove, false);
  assert.equal(tasks[1].scheduledDate, yesterday);
});

test("a lost time is noticed even when the answer to the move is lost", async () => {
  tasks[0].scheduledTime = "06:00:00";
  isTimeLost = true;
  isAnswerLost = true;

  await assert.rejects(moveIfDue(), /06:00/);
  assert.equal(store.settings.autoMove, false);
});

test("access taken back during a move leaves no task titles behind", async () => {
  isRevokedMidRun = true;
  store.client = { clientId: "c", clientSecret: "s" };

  await assert.rejects(moveNow());
  assert.deepEqual(Object.keys(store).filter((key) => ["tasks", "lists", "lastMove", "firstDays", "moveError"].includes(key)), []);
});

test("a daily run queued behind Undo moves nothing back", async () => {
  await moveNow();
  await Promise.all([undoMove(), moveIfDue()]);

  assert.deepEqual(tasks.map((task) => task.scheduledDate), [yesterday, yesterday]);
});

test("a lone refused task stops being retried after three tries", async () => {
  tasks = [tasks[0]];
  failing = "a";

  for (let run = 0; run < 3; run += 1) await assert.rejects(moveIfDue(), /gone/);
  assert.equal(store.autoDay, today);
});

test("Undo says when a task comes back without its time", async () => {
  tasks = [tasks[0]];
  tasks[0].scheduledTime = "06:00:00";
  await moveNow();
  isTimeLost = true;
  await undoMove();

  assert.match(store.moveError, /06:00/);
  assert.equal(store.lastMove, null);
  assert.equal(store.settings.autoMove, false);
});

test("a move cut off before its check is verified by the next run", async () => {
  tasks = [{ ...tasks[0], scheduledDate: today }];
  store.pendingChecks = { a: { title: "a", time: "06:00:00", at: Date.now() } };

  await assert.rejects(moveNow(), /06:00/);
  assert.deepEqual(store.pendingChecks, {});
});

test("several refused tasks still count towards the daily cap", async () => {
  failing = "all";
  tasks = ["a", "b", "c"].map((id) => ({ ...tasks[0], id }));

  for (let run = 0; run < 3; run += 1) await assert.rejects(moveIfDue(), /gone/);
  assert.equal(store.autoDay, today);
});

test("Undo stops at the first lost time and keeps the rest", async () => {
  tasks.forEach((task) => { task.scheduledTime = "06:00:00"; });
  await moveNow();
  isTimeLost = true;
  await undoMove();

  assert.deepEqual(store.lastMove.moves.map(({ id }) => id), ["b"]);
  assert.equal(tasks[1].scheduledDate, today);
});

test("the deadline moves with its task only when asked, and Undo puts it back", async () => {
  const deadline = shiftDay(today, 1);

  tasks = [{ ...tasks[0], deadlineDate: deadline }];
  await moveNow();
  assert.equal(tasks[0].deadlineDate, deadline);
  await undoMove();

  store.settings.moveDeadline = true;
  await moveNow();
  assert.equal(tasks[0].deadlineDate, shiftDay(today, 2));
  await undoMove();
  assert.equal(tasks[0].deadlineDate, deadline);
});

test("a restarted repeat can be undone under its new id", async () => {
  store.settings.repeating = "series";
  tasks = [{ ...tasks[0], recurrenceRule: { dailySchedule: {} } }];

  await moveNow();
  assert.deepEqual(store.lastMove.moves.map(({ id }) => id), ["a+"]);
  assert.equal(store.firstDays, undefined);

  await undoMove();
  assert.equal(tasks[0].scheduledDate, yesterday);
  assert.equal(store.lastMove, null);
});

test("a restart whose answer is lost is never guessed at, so Undo leaves other repeats alone", async () => {
  store.settings.repeating = "series";
  tasks = [{ ...tasks[0], recurrenceRule: { dailySchedule: {} } }];
  isAnswerLost = true;

  await assert.rejects(moveNow(), /gone/);
  assert.equal(store.lastMove, undefined);
});

test("a restarted repeat keeps its priority and colour, also after Undo", async () => {
  store.settings = { ...store.settings, repeating: "series", priorities: { "rest-a": "high" }, taskColours: { "rest-a": "#112233" } };
  store.tasks = { "rest-a": { list: listId, title: "a", webId: "a" } };
  tasks = [{ ...tasks[0], recurrenceRule: { dailySchedule: {} } }];
  publicTasks = true;

  await moveNow();
  assert.deepEqual(store.settings.priorities, { "rest-a+": "high" });
  assert.deepEqual(store.settings.taskColours, { "rest-a+": "#112233" });

  await undoMove();
  assert.deepEqual(store.settings.priorities, { "rest-a++": "high" });
  assert.deepEqual(store.restarts, {});
});

test("marks wait for the next good read, and survive an Undo before it", async () => {
  store.settings = { ...store.settings, repeating: "series", priorities: { "rest-a": "high" } };
  store.tasks = { "rest-a": { list: listId, title: "a", webId: "a" } };
  tasks = [{ ...tasks[0], recurrenceRule: { dailySchedule: {} } }];

  await moveNow();
  await undoMove();
  assert.deepEqual(store.settings.priorities, { "rest-a": "high" });

  // Changed on the old task, which the menu still lists.
  store.settings.priorities["rest-a"] = "low";
  publicTasks = true;
  await syncTasks({ isForced: true });
  assert.deepEqual(store.settings.priorities, { "rest-a++": "low" });
  assert.deepEqual(store.restarts, {});
});
