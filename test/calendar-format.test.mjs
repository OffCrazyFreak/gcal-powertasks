import assert from "node:assert/strict";
import { test } from "node:test";

import { chipSelector, idForms, parseChipKey, viewedDay, webIdFrom } from "../extension/shared/calendar-format.js";
import { indexTasks, resolveChips, taskForChip } from "../extension/shared/task-index.js";

const apiId = "TWVRaF9MSW9kSVlneHZGNw";
const task = { id: apiId, forms: idForms(apiId, "webId_123") };
const byForm = indexTasks([task]);

test("an API id gives its raw, decoded and web forms", () => {
  assert.deepEqual(task.forms, [apiId, "MeQh_LIodIYgxvF7", "webId_123"]);
  assert.equal(webIdFrom("https://tasks.google.com/task/webId_123?sa=6"), "webId_123");
  assert.equal(webIdFrom(undefined), "");
});

test("task, deadline and block chips are told apart from summaries", () => {
  assert.deepEqual(parseChipKey("tasks_abc123"), { id: "abc123", kind: "task" });
  assert.equal(parseChipKey("tasks_/dl_abc123").kind, "deadline");
  assert.equal(parseChipKey("ttb_abc123").kind, "block");
  assert.equal(parseChipKey("tasks_rollover_view"), null);
  assert.equal(parseChipKey("someEventId"), null);
});

test("every id form on a chip finds the task", () => {
  const encoded = Buffer.from("MeQh_LIodIYgxvF7 owner@example.com").toString("base64");

  for (const form of [...task.forms, encoded]) assert.equal(taskForChip(`tasks_${form}`, byForm), task);
  assert.equal(taskForChip("tasks_/dl_webId_123", byForm), task);
  assert.equal(taskForChip("tasks_nothing", byForm), undefined);
});

test("title matches are a counted fallback", () => {
  const chips = [{ key: `tasks_${apiId}` }, { key: "tasks_other" }, { key: "tasks_lost" }];
  const result = resolveChips(chips, { byForm, byId: new Map([[apiId, task]]), byTitle: new Map([["tasks_other", { id: apiId }]]) });

  assert.equal(result.matched.size, 2);
  assert.equal(result.fromTitles, 1);
  assert.deepEqual(result.unmatched, [{ key: "tasks_lost" }]);
});

test("the selector escapes ids and skips the details popup", () => {
  const selector = chipSelector(['tasks_a"]b']);

  assert.ok(selector.includes('tasks_a\\22 ]b'));
  assert.ok(selector.endsWith(":not([data-powertasks-details] *)"));
});

test("the viewed day comes from grid addresses only", () => {
  assert.deepEqual(viewedDay("/calendar/u/0/r/week/2026/3/5", "2026-01-01"), { view: "week", date: "2026-03-05" });
  assert.deepEqual(viewedDay("/calendar/u/0/r", "2026-01-01"), { view: "default", date: "2026-01-01" });
  assert.equal(viewedDay("/calendar/u/0/r/settings", "2026-01-01"), null);
  assert.equal(viewedDay("/calendar/u/0/r/year/2026/1/1", "2026-01-01"), null);
});

test("a borrowed copy does not pass on its finished look or deadline", () => {
  const done = { id: "t", done: true, deadline: "2026-01-01", list: "l" };
  const sources = { byForm: new Map(), byId: new Map([["t", done]]) };
  const read = (hit) => resolveChips([{ key: "tasks_next" }], { ...sources, byTitle: new Map([["tasks_next", hit]]) }).matched.get("tasks_next");

  assert.deepEqual(read({ id: "t", isCopy: true }), { ...done, done: false, deadline: "", since: "", isCopy: true });
  assert.deepEqual(read({ id: "t" }), done);
});

test("the editor recognises native deadlines and ignores PowerTasks fields", async () => {
  const { editorControls } = await import("../extension/shared/calendar-format.js");
  const button = (textContent, own = false) => ({
    textContent, checkVisibility: () => true, closest: () => own, getClientRects: () => [1], matches: (selector) => selector.startsWith("button"), getAttribute: () => null,
  });
  const save = button("Save");
  const controls = [button("Deadline", true), save];
  const dialog = { querySelectorAll: () => controls };

  assert.deepEqual(editorControls(dialog), { save, hasDeadline: false });
  for (const control of [button("Deadline review"), { ...button("Add deadline"), checkVisibility: () => false }]) {
    controls[0] = control;
    assert.equal(editorControls(dialog).hasDeadline, false);
  }
  for (const label of ["Add deadline", "Ajouter une échéance", "Dodaj rok"]) {
    controls[0] = button(label);
    assert.deepEqual(editorControls(dialog), { save, hasDeadline: true });
  }
});
