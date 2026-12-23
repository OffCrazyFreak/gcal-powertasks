import assert from "node:assert/strict";
import { test } from "node:test";

import { buildAuthUrl, challengeFor, readAuthCode } from "../extension/background/oauth-request.js";

test("challenge matches the RFC 7636 example", async () => {
  const challenge = await challengeFor("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk");

  assert.equal(challenge, "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
});

test("sign-in asks for a long-lived token", () => {
  const url = new URL(buildAuthUrl({ clientId: "id", redirectUri: "https://x/", challenge: "c", state: "s" }));

  assert.equal(url.searchParams.get("access_type"), "offline");
  assert.equal(url.searchParams.get("state"), "s");
});

test("an answer with the wrong state is refused", () => {
  assert.throws(() => readAuthCode("https://x/?code=1&state=other", "s"), /did not match/);
  assert.equal(readAuthCode("https://x/?code=1&state=s", "s"), "1");
});
