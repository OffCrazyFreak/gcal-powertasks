import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const run = (command, ...args) => execFileSync(command, args, { cwd: root, encoding: "utf8" });

test("each store gets a manifest it accepts, with every file it names", () => {
  const zips = run("python3", "-I", "scripts/package.py").trim().split("\n");
  const [chrome, firefox] = zips.map((zip) => ({
    names: run("unzip", "-Z1", zip).split("\n"),
    manifest: JSON.parse(run("unzip", "-p", zip, "manifest.json")),
  }));

  assert.ok(!("key" in chrome.manifest) && !("scripts" in chrome.manifest.background));
  assert.ok(firefox.manifest.background.scripts);

  for (const { names, manifest } of [chrome, firefox]) {
    const named = [manifest.background.service_worker, manifest.action.default_popup, manifest.options_ui.page,
      ...Object.values(manifest.icons), ...manifest.content_scripts.flatMap(({ js }) => js), "LICENSE"];

    assert.deepEqual(named.filter((name) => !names.includes(name) || !existsSync(`${root}${name === "LICENSE" ? "" : "extension/"}${name}`)), []);
    assert.ok(!names.includes("config.local.json"));
  }
});
