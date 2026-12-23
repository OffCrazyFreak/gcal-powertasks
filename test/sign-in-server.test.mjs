import assert from "node:assert/strict";
import { test } from "node:test";

import worker from "../server/worker.js";

const env = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "s3cret", ALLOWED_REDIRECTS: "https://a.chromiumapp.org/, http://127.0.0.1/x, https://server/oauth/callback" };
const signIn = { grant_type: "authorization_code", code: "c", code_verifier: "v", redirect_uri: "https://a.chromiumapp.org/" };

async function post(fields, method = "POST") {
  const sent = [];

  globalThis.fetch = async (url, options) => {
    sent.push({ url, body: Object.fromEntries(options.body) });

    return new Response('{"access_token":"t"}', { status: 200 });
  };
  const request = new Request("https://server/token", { method, ...(method === "POST" && { body: new URLSearchParams(fields) }) });
  const answer = await worker.fetch(request, env);

  return { sent, status: answer.status, cors: answer.headers.get("Access-Control-Allow-Origin"), text: await answer.text() };
}

test("a sign-in gets the secret added and only the needed fields go on", async () => {
  const { sent, status, text, cors } = await post({ ...signIn, client_id: "other", scope: "everything" });

  assert.equal(status, 200);
  assert.equal(cors, "*");
  assert.deepEqual(sent[0].body, { ...signIn, client_id: "id", client_secret: "s3cret" });
  assert.equal(text.includes("s3cret"), false);
});

test("a renewal works without an address", async () => {
  const { sent } = await post({ grant_type: "refresh_token", refresh_token: "r" });

  assert.equal(sent[0].body.refresh_token, "r");
});

test("a sign-in answer is handed only to a listed extension", async () => {
  const visit = async (state) => worker.fetch(new Request(`https://server/oauth/callback?code=c&state=${state}`), env);
  const passed = await visit("a.xyz");

  assert.equal(passed.status, 302);
  assert.equal(passed.headers.get("Location"), "https://a.chromiumapp.org/?code=c&state=a.xyz");
  for (const state of ["b.xyz", "", "evil.example%2F.xyz"]) assert.equal((await visit(state)).status, 400);
});

test("other addresses, grants and methods never reach Google", async () => {
  for (const fields of [{ ...signIn, redirect_uri: "https://evil.example/" }, { grant_type: "client_credentials" }, { grant_type: "__proto__" }, { ...signIn, code_verifier: "" }]) {
    const { sent, status } = await post(fields);

    assert.equal(status, 400);
    assert.equal(sent.length, 0);
  }
  assert.equal((await post({}, "GET")).status, 405);
});
