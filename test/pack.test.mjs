import assert from "node:assert/strict";
import { test } from "node:test";

import { packColumns, packRows } from "../extension/shared/pack.js";

const entry = (row, start, days = 1) => ({ row, start, end: start + days });

test("an entry moves up into a freed row, but not into a busy day", () => {
  assert.deepEqual(packRows([entry(1, 0), entry(3, 0), entry(0, 1, 2), entry(2, 2)]), [0, 1, 0, 1]);
});

test("events that shared a day with a hidden one take its width", () => {
  const event = (id, start, end, isHidden = false) => ({ id, start, end, isHidden });
  const places = packColumns([event("a", 0, 60, true), event("b", 30, 90), event("c", 40, 80), event("d", 200, 230)]);

  assert.deepEqual(places.get("b"), { left: 0, width: 0.5 });
  assert.deepEqual(places.get("c"), { left: 0.5, width: 0.5 });
  assert.equal(places.has("d"), false);
});
