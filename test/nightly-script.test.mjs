import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";

const code = readFileSync(new URL("../apps-script/Code.js", import.meta.url), "utf8");

function run(tasks, { isTimeLost = false } = {}) {
  const updated = [];
  let triggers = 1;
  const answers = {
    list_task_lists: () => ({ taskLists: [{ id: "keep", title: "Hobbies" }] }),
    list_tasks: () => ({ tasks }),
    update_task: ({ taskId }) => {
      updated.push(taskId);

      return isTimeLost ? { id: taskId } : tasks.find(({ id }) => id === taskId);
    },
  };
  const context = createContext({
    console: { log() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (name) => name }) },
    Session: { getScriptTimeZone: () => "Europe/Zagreb" },
    Utilities: { formatDate: (date) => date.toISOString().slice(0, 10) },
    ScriptApp: { getProjectTriggers: () => [{}], deleteTrigger: () => { triggers -= 1; } },
    UrlFetchApp: {
      fetch: (url, { payload }) => {
        const call = url.includes("oauth2") ? null : JSON.parse(payload).params;
        const data = call ? { result: { structuredContent: answers[call.name](call.arguments) } } : { access_token: "t" };

        return { getContentText: () => JSON.stringify(data) };
      },
    },
  });

  runInContext(`${code}\nSKIP_LISTS = ["Hobbies"];`, context);

  return { context, updated, triggers: () => triggers };
}

test("only unfinished, single tasks from other lists move", () => {
  const { context, updated } = run([
    { id: "a", taskListId: "l" },
    { id: "b", taskListId: "l", recurrenceRule: {} },
    { id: "c", taskListId: "l", completed: true },
    { id: "d", taskListId: "keep" },
  ]);

  context.moveUnfinished();
  assert.deepEqual(updated, ["a"]);
});

test("a lost time stops the run and removes the nightly trigger", () => {
  const { context, updated, triggers } = run([{ id: "a", scheduledTime: "06:00:00" }, { id: "b" }], { isTimeLost: true });

  assert.throws(() => context.moveUnfinished(), /06:00/);
  assert.deepEqual(updated, ["a"]);
  assert.equal(triggers(), 0);
});
