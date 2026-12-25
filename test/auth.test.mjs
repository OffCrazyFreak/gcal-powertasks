import assert from "node:assert/strict";
import { test } from "node:test";

import { connect, getAccessToken } from "../extension/background/auth.js";

const area = (data) => ({
  get: async (keys) => Object.fromEntries([keys].flat().map((key) => [key, data[key]])),
  set: async (values) => Object.assign(data, values),
  remove: async (keys) => [keys].flat().forEach((key) => delete data[key]),
});

test("tasks are forgotten once Google refuses the renewal, and colours stay", async () => {
  const settings = { lists: { a: { colour: "#4285f4", shown: true } } };
  const local = { refreshToken: "r", tasks: { t: {} }, lists: [{}], firstDays: {}, client: { clientId: "c", clientSecret: "s" }, settings };

  globalThis.chrome = { storage: { local: area(local), session: area({}) } };
  globalThis.fetch = async () => Response.json({ error: "invalid_grant" }, { status: 400 });

  await assert.rejects(getAccessToken(), /invalid_grant/);
  assert.deepEqual(Object.keys(local).sort(), ["client", "isAccessRemoved", "isRevoked", "settings"]);
});

test("signing in counts as seeing the terms only for someone who was signed out", async () => {
  for (const [before, isSeen] of [[{}, true], [{ refreshToken: "old" }, false]]) {
    const local = { ...before, client: { clientId: "c", clientSecret: "s" } };

    globalThis.chrome = {
      storage: { local: area(local), session: area({}) },
      identity: {
        getRedirectURL: () => "https://id.chromiumapp.org/",
        launchWebAuthFlow: async ({ url }) => `https://id.chromiumapp.org/?code=1&state=${encodeURIComponent(new URL(url).searchParams.get("state"))}`,
      },
      runtime: { id: "id" },
    };
    globalThis.fetch = async () => Response.json({ access_token: "a", refresh_token: "new", expires_in: 3600 });
    await connect();

    assert.equal(local.refreshToken, "new");
    assert.equal("seenTerms" in local, isSeen);
  }
});
