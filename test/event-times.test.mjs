import assert from "node:assert/strict";
import { test } from "node:test";

import { clockMinutes, isAfter } from "../extension/shared/event-times.js";

test("either clock is read", () => {
  assert.equal(clockMinutes("14:30"), 14 * 60 + 30);
  assert.equal(clockMinutes("2:30pm"), 14 * 60 + 30);
  assert.equal(clockMinutes("12am"), 0);
});

test("an end is only kept when it is still after the start", () => {
  const start = { day: "20261224", time: "10:00" };

  assert.ok(isAfter({ day: "20261224", time: "11:00" }, start));
  assert.ok(isAfter({ day: "20261225", time: "09:00" }, start));
  assert.ok(!isAfter({ day: "20261224", time: "09:00" }, start));
  assert.ok(!isAfter({ day: "20261223", time: "11:00" }, start));
  assert.ok(isAfter({ day: "20261224", time: "" }, { day: "20261224", time: "" }));
});
