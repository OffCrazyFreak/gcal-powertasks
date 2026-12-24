import assert from "node:assert/strict";
import { test } from "node:test";

import { readPageData } from "../extension/background/store.js";

test("Calendar gets the tasks, with the first planned day of a moved one", async () => {
  const saved = {
    tasks: { a: { list: "l", due: "2026-05-10", deadline: "", done: false, webId: "w" } },
    firstDays: { w: { from: "2026-05-08", to: "2026-05-10" } },
    sync: { fullAt: 1 },
  };

  globalThis.chrome = {
    storage: { local: { get: async (keys) => Object.fromEntries([keys].flat().map((key) => [key, saved[key]]).filter(([, value]) => value)) } },
  };

  const { tasks } = await readPageData();

  assert.equal(tasks[0].since, "2026-05-08");
});
