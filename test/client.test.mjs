import test from "node:test";
import assert from "node:assert/strict";
import { readClient, saveClient, signInRoute } from "../extension/background/client.js";

const server = { clientId: "app", tokenUrl: "https://example.test/token" };

function fakeChrome(local, file, session = {}) {
  const area = (data) => ({
    get: async (key) => ({ [key]: data[key] }),
    set: async (values) => Object.assign(data, values),
    remove: async (keys) => [keys].flat().forEach((key) => delete data[key]),
  });

  globalThis.chrome = { storage: { local: area(local), session: area(session) }, runtime: { getURL: (path) => path } };
  globalThis.fetch = async () => {
    if (!file) throw new Error("no file");
    return Response.json(file);
  };
}

test("saving both fields empty goes back to the sign-in server", async () => {
  const local = { client: { clientId: "mine", clientSecret: "s" }, refreshToken: "r" };

  const session = { accessToken: "a", expiresAt: 1 };

  fakeChrome(local, null, session);
  await saveClient({ clientId: " " }, server);

  assert.deepEqual(local, {});
  assert.deepEqual(session, {});
  assert.equal(await readClient(server), server);
});

test("a blank local file does not hide the sign-in server", async () => {
  fakeChrome({}, { clientId: "", clientSecret: "" });

  assert.equal(await readClient(server), server);
});

test("only the sign-in server's client, outside Firefox, comes back through our domain", () => {
  const via = { callbackUrl: "https://example.test/oauth/callback" };
  const at = (url) => (globalThis.chrome = { identity: { getRedirectURL: () => url } });

  at("https://abc.chromiumapp.org/");
  assert.deepEqual(signInRoute(via, "t"), { redirect: via.callbackUrl, state: "abc.t" });
  assert.deepEqual(signInRoute({}, "t"), { redirect: "https://abc.chromiumapp.org/", state: "t" });
  at("https://abc.extensions.allizom.org/");
  assert.deepEqual(signInRoute(via, "t"), { redirect: "http://127.0.0.1/mozoauth2/abc", state: "t" });
});
