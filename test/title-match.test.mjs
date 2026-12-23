import assert from "node:assert/strict";
import { test } from "node:test";

import { matchByTitle } from "../extension/background/title-match.js";

const tasks = { a: { title: "Buy milk", due: "2026-01-01" }, b: { title: "Call", due: "2026-01-12" } };
const match = (text, known = tasks) => matchByTitle([{ key: "k", text }], known, "en");

test("title and day together match, in either day order", () => {
  assert.deepEqual(match("task: Buy milk, 1 January 2026"), { k: { id: "a" } });
  assert.deepEqual(match("task: Buy milk, January 1, 2026"), { k: { id: "a" } });
});

test("another copy of a repeating task takes its list, from an open copy", () => {
  const known = {
    old: { title: "Pay rent", due: "2026-01-01", list: "l", done: true },
    next: { title: "Pay rent", due: "2026-02-01", list: "l", done: false },
  };

  assert.deepEqual(match("task: Pay rent, 1 March 2026", known), { k: { id: "next", isCopy: true } });
  assert.deepEqual(match("task: Pay rent, 1 March 2026", { ...known, other: { ...known.next, list: "m" } }), {});
});

test("two copies on the same day match when one list owns both", () => {
  const done = { title: "Pay rent", due: "2026-01-01", list: "l", done: true };
  const known = { done, open: { ...done, done: false } };

  assert.deepEqual(match("task: Pay rent, 1 January 2026", known), { k: { id: "open" } });
  assert.deepEqual(match("task: Pay rent, 1 January 2026", { done, open: { ...known.open, list: "m" } }), {});
});

test("partial words, and a title two lists share, do not match", () => {
  assert.deepEqual(match("Calls, January 12"), {});
  assert.deepEqual(match("Buy milk, January 1", { a: { ...tasks.a, list: "l" }, c: { ...tasks.a, list: "m" } }), {});
});

test("a short title does not match a longer one", () => {
  const known = { a: { title: "Call", due: "2026-01-01" }, b: { title: "task", due: "2026-01-01" } };

  assert.deepEqual(match("task: Call mom, 1 January 2026; Call mom", known), {});
  assert.deepEqual(match("task: Call, 1 January 2026", known), { k: { id: "a" } });
});

test("a year or date inside the title does not stand for the day", () => {
  // Two lists own each title, so only the day can tell them apart.
  const twins = (title) => ({ a: { title, due: "2026-01-01", list: "l" }, b: { title, due: "2026-03-03", list: "m" } });

  assert.deepEqual(match("task: Report 2026, 1 January 2027", twins("Report 2026")), {});
  assert.deepEqual(match("task: Pay 1 January, 9 January 2026", twins("Pay 1 January")), {});
  assert.deepEqual(match("task: Report 2026, 1 January 2026", twins("Report 2026")), { k: { id: "a" } });
});

test("a timed block never borrows a copy from another day", () => {
  const known = { a: { title: "Gym", due: "2026-01-01", list: "l", done: true } };

  assert.deepEqual(matchByTitle([{ key: "ttb_x", text: "Gym, 1 March 2026" }], known, "en"), {});
});
