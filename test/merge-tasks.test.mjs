import assert from "node:assert/strict";
import { test } from "node:test";

import { mergeReads } from "../extension/background/merge-tasks.js";

const stored = { a: { list: "1", title: "A" }, b: { list: "1", title: "B" }, c: { list: "gone", title: "C" } };

test("an incremental read adds, updates and deletes", () => {
  const items = [{ id: "a", deleted: true }, { id: "b", title: "B2", status: "completed" }, { id: "d", title: "D" }];
  const merged = mergeReads(stored, [{ list: "1", items, isFull: false }]);

  assert.deepEqual(Object.keys(merged), ["b", "d"]);
  assert.equal(merged.b.done, true);
});

test("a moved task stays in its new list", () => {
  const merged = mergeReads(stored, [
    { list: "2", items: [{ id: "a", title: "A" }], isFull: false },
    { list: "1", items: [{ id: "a", deleted: true }], isFull: false },
  ]);

  assert.equal(merged.a.list, "2");
  assert.equal(merged.b.list, "1");
});

test("a full read drops what is no longer there", () => {
  assert.deepEqual(mergeReads(stored, [{ list: "1", items: [], isFull: true }]), {});
});

test("a task assigned in Docs or Chat is remembered as such", () => {
  const items = [{ id: "a", assignmentInfo: { surfaceType: "DOCUMENT" } }, { id: "b" }];
  const merged = mergeReads({}, [{ list: "1", items, isFull: true }]);

  assert.equal(merged.a.isAssigned, true);
  assert.equal("isAssigned" in merged.b, false);
});

test("the planned day and the deadline are kept apart", () => {
  const item = { id: "e", due: "2026-05-01T00:00:00.000Z", deadline: { date: { year: 2026, month: 5, day: 9 } } };
  const { e } = mergeReads({}, [{ list: "1", items: [item], isFull: true }]);

  assert.equal(e.due, "2026-05-01");
  assert.equal(e.deadline, "2026-05-09");
});
