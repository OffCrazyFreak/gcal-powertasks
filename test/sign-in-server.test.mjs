import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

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

test("the old address forwards its pages but still signs in", async () => {
  const visit = (path, options) => worker.fetch(new Request(`https://powertasks.pages.dev${path}`, options), env);
  const home = await visit("/privacy-policy");

  assert.equal(home.status, 301);
  assert.equal(home.headers.get("Location"), "https://powertasks.app/privacy-policy");
  assert.equal((await visit("/token")).status, 405);
});

test("the bundled server serves its pages, pictures and fonts", async () => {
  const folder = mkdtempSync(join(tmpdir(), "bundle-"));
  const output = join(folder, "worker.mjs");

  execFileSync("python3", ["-I", "server/bundle.py", "A Name", "a@example.com", output]);
  const { default: bundled } = await import(pathToFileURL(output));
  const get = (path) => bundled.fetch(new Request(`https://powertasks.app${path}`), env);

  assert.equal((await get("/shot.png")).headers.get("Content-Type"), "image/png");
  assert.equal((await get("/favicon.ico")).headers.get("Content-Type"), "image/png");
  assert.equal((await get("/logos/edge.svg")).headers.get("Content-Type"), "image/svg+xml");
  for (const font of ["/figtree.woff2", "/gabarito.woff2"]) assert.equal((await get(font)).headers.get("Content-Type"), "font/woff2");
  for (const path of ["/", "/terms-of-use", "/privacy-policy", "/uninstalled"]) {
    const answer = await get(path);

    assert.equal(answer.headers.get("Content-Type"), "text/html; charset=utf-8");
    // The home page leaves the contact to the pages it links to.
    if (path !== "/") assert.match(await answer.text(), /A Name, Croatia\. a@example\.com/);
  }
  rmSync(folder, { recursive: true });
});

test("a name with quotes and backslashes cannot break the bundle", async () => {
  const folder = mkdtempSync(join(tmpdir(), "bundle-"));
  const output = join(folder, "worker.mjs");

  execFileSync("python3", ["-I", "server/bundle.py", 'Ćiro "Q" \\u1 ${x} `y`', "a@example.com", output]);
  const { default: bundled } = await import(pathToFileURL(output));

  assert.ok((await (await bundled.fetch(new Request("https://powertasks.app/terms-of-use"), env)).text()).includes('Ćiro "Q" \\u1 ${x} `y`'));
  rmSync(folder, { recursive: true });
});

test("old policy addresses redirect directly to the new canonical pages", async () => {
  for (const host of ["powertasks.app", "powertasks.pages.dev"]) {
    for (const [old, current] of [["privacy", "privacy-policy"], ["terms", "terms-of-use"]]) {
      const response = await worker.fetch(new Request(`https://${host}/${old}?from=menu`), env);

      assert.equal(response.status, 301);
      assert.equal(response.headers.get("Location"), `https://powertasks.app/${current}?from=menu`);
    }
  }
});

test("search engines can discover only the three public pages in the sitemap", async () => {
  const get = (path) => worker.fetch(new Request(`https://powertasks.app${path}`), env);
  const sitemap = await (await get("/sitemap.xml")).text();

  assert.match(await (await get("/robots.txt")).text(), /Sitemap: https:\/\/powertasks.app\/sitemap.xml/);
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(urls, ["/", "/privacy-policy", "/terms-of-use"].map((path) => `https://powertasks.app${path}`));
  for (const url of urls) assert.ok((await (await get(new URL(url).pathname)).text()).includes(`rel="canonical" href="${url}"`));
  assert.match(await (await get("/uninstalled")).text(), /name="robots" content="noindex"/);
});
