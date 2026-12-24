import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";

const code = readFileSync(new URL("../apps-script/Code.js", import.meta.url), "utf8");

function run(tasks, { isTimeLost = false, refused = "", skip = ["Hobbies"], repeating = "missed" } = {}) {
  const updated = [];
  const restarted = [];
  const sleeps = [];
  let triggers = 1;
  const answers = {
    list_task_lists: () => ({ taskLists: [{ id: "keep", title: "Hobbies" }] }),
    list_tasks: () => ({ tasks }),
    update_task: ({ taskId, updateSeries }) => {
      if (taskId === refused) throw new Error("refused");
      updated.push(taskId);
      if (updateSeries) restarted.push(taskId);

      return isTimeLost ? { id: taskId } : tasks.find(({ id }) => id === taskId);
    },
  };
  const context = createContext({
    console: { log() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (name) => (name === "PENDING" ? null : name), setProperty() {}, deleteProperty() {} }) },
    Session: { getScriptTimeZone: () => "Europe/Zagreb" },
    Utilities: { formatDate: (date) => date.toISOString().slice(0, 10), sleep: (time) => sleeps.push(time) },
    ScriptApp: { getProjectTriggers: () => [{}], deleteTrigger: () => { triggers -= 1; } },
    UrlFetchApp: {
      fetch: (url, { payload }) => {
        const call = url.includes("oauth2") ? null : JSON.parse(payload).params;
        const data = call ? { result: { structuredContent: answers[call.name](call.arguments) } } : { access_token: "t" };

        return { getContentText: () => JSON.stringify(data), getResponseCode: () => 200 };
      },
    },
  });

  runInContext(`${code}\nSKIP_LISTS = ${JSON.stringify(skip)};\nREPEATING = ${JSON.stringify(repeating)};`, context);

  return { context, updated, restarted, sleeps, triggers: () => triggers };
}

test("repeating tasks follow the setting", () => {
  const rule = { dailySchedule: {} };
  const copies = [["a", "2026-01-01"], ["b", "2026-01-02"]].map(([id, scheduledDate]) => ({ id, taskListId: "l", title: "Read", scheduledDate, recurrenceRule: rule }));
  const moved = (repeating) => {
    const { context, updated, restarted } = run(copies, { repeating });

    context.moveUnfinished();

    return { updated, restarted };
  };

  assert.deepEqual(moved("missed"), { updated: ["a", "b"], restarted: [] });
  assert.deepEqual(moved("series"), { updated: ["b"], restarted: ["b"] });
  assert.deepEqual(moved("off"), { updated: [], restarted: [] });
});

test("only unfinished tasks from other lists move", () => {
  const { context, updated } = run([
    { id: "a", taskListId: "l" },
    { id: "b", taskListId: "l" },
    { id: "c", taskListId: "l", completed: true },
    { id: "d", taskListId: "keep" },
  ]);

  context.moveUnfinished();
  assert.deepEqual(updated, ["a", "b"]);
});

test("a lost time stops the run and removes the nightly trigger", () => {
  const { context, updated, triggers } = run([{ id: "a", scheduledTime: "06:00:00" }, { id: "b" }], { isTimeLost: true });

  assert.throws(() => context.moveUnfinished(), /06:00/);
  assert.deepEqual(updated, ["a"]);
  assert.equal(triggers(), 0);
});

test("a refused task is reported and the rest still move", () => {
  const { context, updated } = run([{ id: "a", title: "A" }, { id: "b", title: "B" }], { refused: "a" });

  assert.throws(() => context.moveUnfinished(), /A: refused/);
  assert.deepEqual(updated, ["b"]);
});

test("a skipped list that no longer exists stops the run", () => {
  const { context, updated } = run([{ id: "a" }], { skip: ["hobbies"] });

  assert.throws(() => context.moveUnfinished(), /nothing was moved/);
  assert.deepEqual(updated, []);
});

test("changes are spaced out to stay within Google's limit", () => {
  const { context, sleeps } = run([{ id: "a" }, { id: "b" }, { id: "c" }]);

  context.moveUnfinished();
  assert.deepEqual(sleeps, [2100, 2100]);
});
