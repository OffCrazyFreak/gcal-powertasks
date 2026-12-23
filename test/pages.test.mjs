import assert from "node:assert/strict";
import { test } from "node:test";

import { createActions } from "../extension/pages/actions.js";
import { latestOnly } from "../extension/pages/latest.js";
import { retry } from "../extension/shared/retry.js";

test("a background change redraws only for shown data and with no picker open", () => {
  let listener;
  let isPickerOpen = false;
  let draws = 0;

  globalThis.chrome = { storage: { onChanged: { addListener: (added) => { listener = added; } } } };
  globalThis.document = { querySelector: () => (isPickerOpen ? {} : null) };
  createActions({ draw: () => { draws += 1; }, showError() {} });

  listener({ somethingElse: {} }, "local");
  listener({ tasks: {} }, "session");
  isPickerOpen = true;
  listener({ tasks: {} }, "local");
  assert.equal(draws, 0);

  isPickerOpen = false;
  listener({ sync: {} }, "local");
  assert.equal(draws, 1);
});

test("an older redraw that finishes late is dropped", async () => {
  const releases = [];
  const shown = [];
  const draw = latestOnly(() => new Promise((resolve) => releases.push(resolve)), (data) => shown.push(data));
  const [first, second] = [draw(), draw()];

  releases[1]("new");
  releases[0]("old");
  await Promise.all([first, second]);

  assert.deepEqual(shown, ["new"]);
});

test("a failed first question is asked again", async () => {
  let calls = 0;
  const answer = await retry(async () => {
    calls += 1;
    if (calls < 3) throw new Error("worker waking");

    return "data";
  }, { delays: [1] });

  assert.equal(answer, "data");
});
