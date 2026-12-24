import assert from "node:assert/strict";
import { test } from "node:test";

import { clockMinutes, judgeChange } from "../extension/shared/event-times.js";

const times = (start, end, day = "20261224", endDay = day) => ({ start: { day, time: start }, end: { day: endDay, time: end } });

test("either clock is read", () => {
  assert.equal(clockMinutes("14:30"), 14 * 60 + 30);
  assert.equal(clockMinutes("14.30"), 14 * 60 + 30);
  assert.equal(clockMinutes("2:30pm"), 14 * 60 + 30);
  assert.equal(clockMinutes("12am"), 0);
});

test("a dragged end is restored, a chosen one is not", () => {
  const before = times("10:00", "12:00");

  assert.equal(judgeChange(before, times("09:00", "11:00")), "restore");
  assert.equal(judgeChange(before, times("09:00", "13:00")), "take");
  assert.equal(judgeChange(before, times("09:00", "12:00")), "wait");
  assert.equal(judgeChange(before, before), "take");
});

test("an end that would not follow the start stays as Calendar chose", () => {
  assert.equal(judgeChange(times("10:00", "12:00"), times("13:00", "15:00")), "take");
});

test("all-day events keep their last day, and switching all-day is left alone", () => {
  const trip = times("", "", "20261224", "20261226");

  assert.equal(judgeChange(trip, times("", "", "20261226", "20261228")), "restore");
  assert.equal(judgeChange(trip, times("10:00", "11:00")), "take");
});
