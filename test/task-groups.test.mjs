import assert from "node:assert/strict";
import { test } from "node:test";

import { isTypedOut } from "../extension/shared/dates.js";
import { normaliseSettings } from "../extension/shared/settings.js";
import { countMovable, searchTasks, todayGroups } from "../extension/shared/task-groups.js";

const task = (id, due, more = {}) => ({ id, due, title: `Task ${id}`, list: "work", done: false, ...more });
const tasks = [task("a", "2026-12-20"), task("b", "2026-12-24"), task("c", "2026-12-24", { title: "Seminar paper" }),
  task("d", "2026-10-01"), task("e", "2026-12-20", { done: true }), task("f", "2026-12-23", { list: "off" }), task("g", "")];
const settings = normaliseSettings({ priorities: { c: "urgent", b: "low", a: "nonsense" },
  lists: { off: { colour: "#000000", shown: false, move: false } } });
const ids = (found) => found.map(({ id }) => id);

test("today's view splits late from today, ranks by priority and skips hidden lists", () => {
  const groups = todayGroups(tasks, settings, "2026-12-24");

  assert.deepEqual(ids(groups.late), ["d", "a"]);
  assert.deepEqual(ids(groups.today), ["c", "b"]);
  assert.ok(!("a" in settings.priorities));
});

test("search matches every word, open tasks first", () => {
  assert.deepEqual(ids(searchTasks(tasks, "PAPER sem", settings)), ["c"]);
  assert.equal(searchTasks(tasks, "task", settings).at(-1).id, "e");
});

test("the Calendar button counts only what the mover would take", () => {
  assert.equal(countMovable(tasks, settings, "2026-12-24"), 1);
});

test("a half typed year is not taken as a date", () => {
  assert.deepEqual(["0002-12-24", "0202-12-24", "2026-12-24", ""].map(isTypedOut), [false, false, true, true]);
});
