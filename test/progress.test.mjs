import assert from "node:assert/strict";
import { test } from "node:test";

import { mondayOf, summarise } from "../extension/shared/progress.js";

test("weeks start on Monday", () => {
  assert.equal(mondayOf("2026-12-24"), "2026-12-21");
  assert.equal(mondayOf("2026-12-21"), "2026-12-21");
  assert.equal(mondayOf("2026-12-27"), "2026-12-21");
});

test("finished tasks are counted by day, week and list", () => {
  const tasks = [
    { list: "a", completed: "2026-12-24" }, { list: "a", completed: "2026-12-22" },
    { list: "b", completed: "2026-12-14" }, { list: "b", completed: "2025-01-01" }, { list: "b" },
  ];
  const summary = summarise(tasks, "2026-12-24");

  assert.equal(summary.today, 1);
  assert.equal(summary.week, 2);
  assert.equal(summary.weeks.length, 12);
  assert.deepEqual(summary.weeks.at(-2), { start: "2026-12-14", count: 1 });
  assert.deepEqual(summary.byList, { a: 2, b: 1 });
});
