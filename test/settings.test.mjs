import assert from "node:assert/strict";
import { test } from "node:test";

import { exportSettings, importSettings } from "../extension/shared/settings-file.js";
import { addNewLists, applyPatch, normaliseSettings } from "../extension/shared/settings.js";

const settings = addNewLists(normaliseSettings(), [{ id: "1", title: "Work" }, { id: "2", title: "Other" }]);

function fileWith(change) {
  const file = JSON.parse(exportSettings(settings));

  change(file);

  return JSON.stringify(file);
}

test("lists start with their agreed colours and keep them after a rename", () => {
  assert.equal(settings.lists["1"].colour, "#7cb342");
  assert.equal(addNewLists(settings, [{ id: "1", title: "BEST" }]).lists["1"].colour, "#7cb342");
});

test("a patch changes one list field and removes a task colour with null", () => {
  const next = applyPatch(applyPatch(settings, { taskColours: { t: "#d50000" } }), { lists: { 1: { shown: false } } });

  assert.deepEqual(next.lists["1"], { colour: "#7cb342", shown: false });
  assert.deepEqual(next.lists["2"], settings.lists["2"]);
  assert.deepEqual(applyPatch(next, { taskColours: { t: null } }).taskColours, {});
});

test("an exported file imports unchanged", () => {
  assert.deepEqual(importSettings(exportSettings(settings)), settings);
});

test("broken files are refused with a reason", () => {
  assert.throws(() => importSettings("nope"), /not a settings file/);
  assert.throws(() => importSettings("{}"), /not a settings file/);
  assert.throws(() => importSettings(fileWith((file) => { file.version = 9; })), /different version/);
  assert.throws(() => importSettings(fileWith((file) => { file.settings.style = "neon"; })), /style/);
  assert.throws(() => importSettings(fileWith((file) => { file.settings.lists["1"].colour = "red;}"; })), /lists/);
  assert.throws(() => importSettings(fileWith((file) => { file.settings.taskColours = { t: 1 }; })), /taskColours/);
});

test("a list named like an object property still gets a colour", () => {
  assert.match(addNewLists(normaliseSettings(), [{ id: "1", title: "constructor" }]).lists["1"].colour, /^#[0-9a-f]{6}$/);
});
