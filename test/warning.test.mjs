import assert from "node:assert/strict";
import { test } from "node:test";

import { diagnosticsText } from "../extension/shared/diagnostics.js";
import { DEFAULTS } from "../extension/shared/settings.js";
import { warningFor } from "../extension/shared/warning.js";

const base = {
  lost: 0,
  chipCount: 0,
  isRead: true,
  settings: DEFAULTS,
  tasks: [{ due: "2026-05-10", done: false, list: "l" }],
  view: { view: "week", date: "2026-05-10" },
  today: "2026-05-10",
};

test("warns about unmatched chips and about missing chips", () => {
  assert.equal(warningFor({ ...base, lost: 2, chipCount: 2 }).kind, "unmatched");
  assert.equal(warningFor(base).kind, "noChips");
});

test("stays quiet when nothing is wrong or cannot be known", () => {
  const quiet = [
    { chipCount: 1 },
    { isRead: false },
    { view: null },
    { view: { view: "day", date: "2026-05-09" }, tasks: [{ due: "2026-05-09", done: false }] },
    { settings: { ...DEFAULTS, enabled: false }, lost: 1 },
    { settings: { ...DEFAULTS, lists: { l: { shown: false } } } },
  ];

  for (const change of quiet) assert.equal(warningFor({ ...base, ...change }), null);
});

test("diagnostics carry ids and counts, never titles", () => {
  const lost = [{ key: "tasks_x", kind: "task", title: "Secret plan" }];
  const text = diagnosticsText({ chips: lost, matched: 0, fromTitles: 0, lost, tasks: 3, warning: null });

  assert.ok(text.includes("tasks_x"));
  assert.ok(!text.includes("Secret"));
});
