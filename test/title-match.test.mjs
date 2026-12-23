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
