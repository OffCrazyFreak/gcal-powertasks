import assert from "node:assert/strict";
import { test } from "node:test";

import { matchByTitle } from "../extension/background/title-match.js";

const tasks = { a: { title: "Buy milk", due: "2026-01-01" }, b: { title: "Call", due: "2026-01-12" } };
const match = (text, known = tasks) => matchByTitle([{ key: "k", text }], known, "en");

test("title and day together match, in either day order", () => {
  assert.deepEqual(match("task: Buy milk, 1 January 2026"), { k: "a" });
  assert.deepEqual(match("task: Buy milk, January 1, 2026"), { k: "a" });
});

test("partial words, other days and doubles do not match", () => {
  assert.deepEqual(match("Buy milk, January 12, 2026"), {});
  assert.deepEqual(match("Calls, January 12"), {});
  assert.deepEqual(match("Buy milk, January 1, 2027"), {});
  assert.deepEqual(match("Buy milk, January 1", { a: tasks.a, c: { ...tasks.a } }), {});
});

test("a short title does not match a longer one", () => {
  const known = { a: { title: "Call", due: "2026-01-01" }, b: { title: "task", due: "2026-01-01" } };

  assert.deepEqual(match("task: Call mom, 1 January 2026; Call mom", known), {});
  assert.deepEqual(match("task: Call, 1 January 2026", known), { k: "a" });
  assert.deepEqual(match("Call", { a: known.a }), {});
});

test("a year or date inside the title does not stand for the day", () => {
  const known = { a: { title: "Report 2026", due: "2026-01-01" }, b: { title: "Pay 1 January", due: "2026-01-01" } };

  assert.deepEqual(match("task: Report 2026, 1 January 2027", known), {});
  assert.deepEqual(match("task: Pay 1 January, 9 January 2026", known), {});
  assert.deepEqual(match("task: Report 2026, 1 January 2026", known), { k: "a" });
});
