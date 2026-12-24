import assert from "node:assert/strict";
import { test } from "node:test";

import { dayFromKey, endMinutes, isEventKey, isOver } from "../extension/shared/calendar-format.js";

test("Calendar's day numbers become dates", () => {
  assert.equal(dayFromKey("29054"), "2026-11-30");
  assert.equal(dayFromKey("29077"), "2026-12-21");
});

test("an end time is read from either clock, and a lone start gives none", () => {
  assert.equal(endMinutes("16:00 to 18:30, Trip"), 18 * 60 + 30);
  assert.equal(endMinutes("08:57 – 12:27"), 12 * 60 + 27);
  assert.equal(endMinutes("4 – 5:30pm"), 17 * 60 + 30);
  assert.equal(endMinutes("11:00 Therapy"), null);
  assert.equal(endMinutes("All day"), null);
  assert.equal(endMinutes("13:00 – 14:00 Ante"), 14 * 60);
  assert.equal(endMinutes("08:00 – 09:00Pilates"), 9 * 60);
  assert.equal(endMinutes("Shifts 8-10"), null);
  assert.equal(endMinutes("22:00 – 01:00"), 25 * 60);
});

test("only what has ended is over", () => {
  const now = { today: "2026-12-24", minutes: 12 * 60 };

  assert.ok(isOver({ day: "2026-12-23", ends: null }, now));
  assert.ok(isOver({ day: "2026-12-24", ends: 11 * 60 }, now));
  assert.ok(!isOver({ day: "2026-12-24", ends: 13 * 60 }, now));
  assert.ok(!isOver({ day: "2026-12-24", ends: null }, now));
  assert.ok(!isOver({ day: "2026-12-25", ends: null }, now));
});

test("tasks are never treated as events", () => {
  assert.ok(isEventKey("bday_1"));
  assert.ok(!isEventKey("tasks_abc"));
  assert.ok(!isEventKey(""));
});

test("today's ended events can be kept", () => {
  const now = { today: "2026-12-24", minutes: 12 * 60 };

  assert.ok(!isOver({ day: "2026-12-24", ends: 11 * 60 }, now, { keepTodayEvents: true }));
  assert.ok(isOver({ day: "2026-12-23", ends: null }, now, { keepTodayEvents: true }));
});
