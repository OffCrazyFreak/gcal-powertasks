import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

test("without keys no store is contacted", () => {
  const output = execFileSync("python3", ["-I", "scripts/publish.py", "9.9.9"], { env: { PATH: process.env.PATH }, encoding: "utf8" });

  assert.match(output, /Edge: skipped/);
  assert.match(output, /Chrome: skipped/);
});

test("a retry only attempts the requested store", () => {
  for (const store of ["Edge", "Chrome"]) {
    const output = execFileSync("python3", ["-I", "scripts/publish.py", "9.9.9", store], { env: { PATH: process.env.PATH }, encoding: "utf8" });

    assert.equal(output.trim(), `${store}: skipped, its keys are not set`);
  }
});

test("an unknown store cannot trigger a full retry", () => {
  assert.throws(() => execFileSync("python3", ["-I", "scripts/publish.py", "9.9.9", "Other"], { env: { PATH: process.env.PATH }, stdio: "pipe" }));
});

test("a manual retry fails when the selected store has no keys", () => {
  const env = { PATH: process.env.PATH, GITHUB_EVENT_NAME: "workflow_dispatch" };

  assert.throws(() => execFileSync("python3", ["-I", "scripts/publish.py", "9.9.9", "Edge"], { env, stdio: "pipe" }), /Edge: missing store keys/);
});
