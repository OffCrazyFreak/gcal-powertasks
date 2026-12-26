import assert from "node:assert/strict";
import { test } from "node:test";
import { dayLabel, hoverColour, taskLink } from "../extension/pages/views/task-row.js";

test("task links use the Google web id and cannot leave the task route", () => {
  assert.equal(taskLink("abc_DEF-23"), "https://tasks.google.com/task/abc_DEF-23");
  for (const id of [null, undefined, "", "..", "/path", "?redirect=x", "https://example.org"]) assert.equal(taskLink(id), "");
});

test("a task moved to today keeps its original weekday in the menu", () => {
  const today = "2026-12-26";
  const task = { due: today, since: "2026-12-22" };

  assert.equal(dayLabel(task, today), "↩ Tue");
  assert.equal(dayLabel({ ...task, done: true }, today), "done");
  assert.equal(dayLabel({ due: today }, today), "today");
});

test("hover keeps readable colours and adjusts low contrast ones", () => {
  assert.equal(hoverColour("#6a23c1", "#ffffff"), "#6a23c1");
  for (const colour of ["#ffffff", "#1f1f1f"]) assert.notEqual(hoverColour(colour, "#ffffff"), "#1f1f1f");
  assert.notEqual(hoverColour("#e3e3e3", "#1e1f20"), "#e3e3e3");
  assert.notEqual(hoverColour("#111111", "#1e1f20"), "#111111");
});
