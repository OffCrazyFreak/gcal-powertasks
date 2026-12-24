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

test("lists start with different colours and keep them after a rename", () => {
  assert.deepEqual([settings.lists["1"].colour, settings.lists["2"].colour], ["#4285f4", "#0b8043"]);
  assert.deepEqual(addNewLists(settings, [{ id: "1", title: "Renamed" }]).lists["1"], settings.lists["1"]);
});

// Settings as version 0.4.0 saved them. A change that breaks this needs a migration first.
test("settings saved by an earlier version still load unchanged", () => {
  const saved = {
    enabled: true, fadeFinished: true, deadlineWarning: true, singleTaskColours: true, showFirstDay: true, autoMove: true,
    style: "outline", maxAge: 14, lists: { a: { colour: "#4285f4", shown: true, move: false } }, taskColours: { t: "#d50000" },
  };

  assert.deepEqual(normaliseSettings(saved), { ...saved, hideDone: false, hidePast: false, moveDeadline: false, keepEventEnd: false });
});

test("a patch changes one list field and removes a task colour with null", () => {
  const next = applyPatch(applyPatch(settings, { taskColours: { t: "#d50000" } }), { lists: { 1: { shown: false } } });

  assert.deepEqual(next.lists["1"], { ...settings.lists["1"], shown: false });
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
