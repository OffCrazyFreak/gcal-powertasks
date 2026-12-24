import assert from "node:assert/strict";
import { test } from "node:test";

import { getAccessToken } from "../extension/background/auth.js";

test("tasks are forgotten once Google refuses the renewal, and colours stay", async () => {
  const settings = { lists: { a: { colour: "#4285f4", shown: true } } };
  const local = { refreshToken: "r", tasks: { t: {} }, lists: [{}], firstDays: {}, client: { clientId: "c", clientSecret: "s" }, settings };
  const area = (data) => ({
    get: async (keys) => Object.fromEntries([keys].flat().map((key) => [key, data[key]])),
    set: async (values) => Object.assign(data, values),
    remove: async (keys) => [keys].flat().forEach((key) => delete data[key]),
  });

  globalThis.chrome = { storage: { local: area(local), session: area({}) } };
  globalThis.fetch = async () => Response.json({ error: "invalid_grant" }, { status: 400 });

  await assert.rejects(getAccessToken(), /invalid_grant/);
  assert.deepEqual(Object.keys(local).sort(), ["client", "isAccessRemoved", "isRevoked", "settings"]);
});
