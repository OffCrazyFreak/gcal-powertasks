import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

test("without keys no store is contacted", () => {
  const output = execFileSync("python3", ["-I", "scripts/publish.py", "9.9.9"], { env: { PATH: process.env.PATH }, encoding: "utf8" });

  assert.match(output, /Edge: skipped/);
  assert.match(output, /Chrome: skipped/);
});
