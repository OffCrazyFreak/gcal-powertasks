import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { before, test } from "node:test";
import { pathToFileURL } from "node:url";

import { buttonFor, detectBrowser, logoFor } from "../server/home/store-button.js";
import { FIREFOX_IS_LIVE } from "../server/home/stores.js";

const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15";
let page;
let terms;
let privacy;

before(async () => {
  const folder = mkdtempSync(join(tmpdir(), "home-"));
  const output = join(folder, "worker.mjs");

  execFileSync("python3", ["-I", "server/bundle.py", "A Name", "a@example.com", output]);
  const { default: worker } = await import(pathToFileURL(output));

  const read = async (path) => (await worker.fetch(new Request(`https://powertasks.app${path}`), {})).text();

  [page, terms, privacy] = await Promise.all(["/", "/terms-of-use", "/privacy-policy"].map(read));
  rmSync(folder, { recursive: true });
});

test("the home page says what Google's review looks for", () => {
  assert.match(page, /It asks for your Google Tasks to colour, move and edit them, and for Google Drive only if you sync settings\./);
  assert.match(page, /<a href="\/privacy-policy">Privacy policy<\/a>/);
  assert.match(page, /<a href="\/terms-of-use">Terms of use<\/a>/);
});

test("the home page loads nothing from other sites", () => {
  // Links open only when pressed, and the script holds the store links. Any other address would be a load.
  const rest = page.replaceAll("\\/", "/").replace(/<a [^>]*href="[^"]*"|<link rel="canonical"[^>]*>|<meta [^>]*>/g, "");
  const addresses = [...rest.matchAll(/(?:https?:)?\/\/(?=[\w[])[^\s"'`()<>]+/gi)].map(([address]) => new URL(address, "https://x.example").hostname);
  const linked = ["chromewebstore.google.com", "microsoftedge.microsoft.com", "addons.mozilla.org", "powertasks.app", "schema.org"];

  assert.deepEqual([...new Set(addresses)].filter((host) => !linked.includes(host)), []);
  assert.doesNotMatch(rest, /(?:src(?:set)?\s*=\s*|url\()["']?(?:https?:)?\/\//i);
  assert.doesNotMatch(rest, /<script[^>]+src=|@import|\bfetch\(|\bimport\(/i);
});

test("the terms say what the home page leaves out", () => {
  assert.match(terms, /not made, endorsed or supported by Google/);
  assert.match(terms, /"as is"/);
  assert.match(terms, /a@example\.com/);
});

test("every browser is shown with its logo, and only Firefox can wait for review", () => {
  const names = [...page.matchAll(/src="\/logos\/(\w+)\.svg"/g)].map(([, name]) => name);

  assert.deepEqual(names, ["chrome", "edge", "firefox", "brave", "opera", "vivaldi"]);
  assert.equal((page.match(/class="browser soon"/g) ?? []).length, FIREFOX_IS_LIVE ? 0 : 1);
});

test("the tour has a tab list and no pause button", () => {
  assert.match(page, /role="tablist" aria-label="Features"/);
  assert.doesNotMatch(page, /Pause animations|id="play"/);
});

test("the styles and the script are filled in, and the script is one valid module", () => {
  const [, script] = page.match(/<script type="module">([\s\S]*)<\/script>\n<\/body>/);

  assert.match(page, /<style>@font-face/);
  assert.doesNotMatch(script, /^(?:import|export) /m);
  // Two files with the same top-level name would only fail in the browser.
  execFileSync("node", ["--check", "--input-type=module", "-"], { input: script });
});

test("the button fits the browser", () => {
  const cases = [
    [WINDOWS, {}, "chrome"],
    [WINDOWS, { isBrave: true }, "brave"],
    [`${WINDOWS} Edg/145.0.0.0`, {}, "edge"],
    [`${WINDOWS} OPR/129.0.0.0`, {}, "opera"],
    ["Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0", {}, "firefox"],
    [MAC, {}, "safari"],
    // An iPad calls itself a Mac.
    [MAC, { touchPoints: 5 }, "mobile"],
    ["Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36", {}, "mobile"],
    ["Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/30.0 Chrome/143.0.0.0 Safari/537.36", {}, "unknown"],
    ["", {}, "unknown"],
  ];

  for (const [agent, signs, id] of cases) assert.equal(detectBrowser(agent, signs).id, id, agent);
});

test("the button wears the logo of the browser it found", () => {
  for (const id of ["chrome", "brave", "opera", "edge", "firefox"]) assert.ok(existsSync(`server/home${logoFor({ id })}`), id);
  for (const id of ["safari", "mobile", "unknown"]) assert.equal(logoFor({ id }), null);
});

test("an old browser is told to update, by the versions in the manifest", () => {
  const manifest = JSON.parse(readFileSync("extension/manifest.json", "utf8"));
  const chrome = Number(manifest.minimum_chrome_version);
  const firefox = Number.parseInt(manifest.browser_specific_settings.gecko.strict_min_version, 10);
  const isOld = (agent) => detectBrowser(agent).isOld;

  assert.deepEqual([chrome - 1, chrome].map((version) => isOld(`Chrome/${version}.0`)), [true, false]);
  assert.deepEqual([firefox - 1, firefox].map((version) => isOld(`Firefox/${version}.0`)), [true, false]);
  assert.match(buttonFor({ id: "chrome", isOld: true }).note, /Update your browser/);
});

test("every button either opens a store, sends the link or says why not", () => {
  for (const id of ["chrome", "brave", "opera", "edge", "firefox", "safari", "mobile", "unknown"]) {
    const { text, href, isShare, note } = buttonFor({ id });

    assert.ok(text);
    assert.ok(href || isShare || note, id);
  }
});

test("the legal pages share the home page fonts and link back with an independent backdrop", () => {
  for (const [path, html] of [["/privacy-policy", privacy], ["/terms-of-use", terms]]) {
    assert.ok(html.includes(`href="${path}" aria-current="page"`));
    assert.match(html, /href="\/">[\s\S]*?<svg[\s\S]*?<\/svg>PowerTasks<\/a>/);
    assert.match(html, /<canvas id="backdrop" aria-hidden="true">/);
    assert.match(html, /new Backdrop/);
    assert.match(html, /prefers-reduced-motion/);
    assert.doesNotMatch(html, /new Carousel|<script[^>]+src=/);
    for (const font of ["figtree", "gabarito"]) {
      assert.ok(html.includes(`url(/${font}.woff2)`));
    }
  }
});

test("each public page has a distinct description and the current sharing picture", () => {
  const summaries = new Set();

  for (const html of [page, privacy, terms]) {
    const summary = html.match(/<meta name="description" content="([^"]+)">/)[1];
    summaries.add(summary);
    assert.ok(html.includes(`property="og:description" content="${summary}"`));
    assert.equal(html.split("https://powertasks.app/shot.png?v=3").length, 3);
    assert.ok(html.includes('href="/icon.png?v=2"'));
    assert.match(html, /property="og:image:alt" content="PowerTasks/);
  }
  assert.equal(summaries.size, 3);
});
