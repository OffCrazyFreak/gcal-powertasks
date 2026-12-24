import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { syncSettings } from "../extension/background/drive-sync.js";
import { updateSettings } from "../extension/background/store.js";
import { DEFAULTS } from "../extension/shared/settings.js";

let store;
let file;

const area = (data) => ({
  get: async (keys) => Object.fromEntries([keys].flat().filter((key) => key in data).map((key) => [key, structuredClone(data[key])])),
  set: async (values) => Object.assign(data, structuredClone(values)),
  remove: async () => {},
});

globalThis.fetch = async (url, { method = "GET", body } = {}) => {
  if (method !== "GET") file = body.startsWith("{") ? body : body.split("\r\n\r\n").at(-1).split("\r\n")[0];
  if (url.includes("alt=media")) return new Response(file);

  return Response.json({ files: file ? [{ id: "f" }] : [] });
};

beforeEach(() => {
  file = null;
  store = { settings: { syncDrive: true } };
  globalThis.chrome = { permissions: { getAll: async () => ({}) }, storage: { local: area(store), session: area({ accessToken: "t", expiresAt: Date.now() + 100000 }) } };
});

const remote = (settings, savedAt) => JSON.stringify({ app: "gcal-powertasks", version: 1, settings: { ...DEFAULTS, ...settings }, savedAt });

test("the first device uploads, and a later change replaces the copy", async () => {
  await syncSettings();
  assert.equal(JSON.parse(file).settings.style, "solid");

  await updateSettings({ style: "outline" });
  await syncSettings();
  assert.equal(JSON.parse(file).settings.style, "outline");
});

test("a new device takes the saved copy, but keeps what belongs to this computer", async () => {
  file = remote({ style: "faded", autoMove: true }, 5);
  await syncSettings();

  assert.equal(store.settings.style, "faded");
  assert.equal(store.settings.autoMove, false);
  assert.equal(store.settings.syncDrive, true);
  assert.equal(store.settingsSavedAt, 5);
});

test("nothing is sent while sync is off, and a failure is kept to show", async () => {
  store.settings.syncDrive = false;
  await syncSettings();
  assert.equal(file, null);

  store.settings.syncDrive = true;
  file = "not json";
  await syncSettings();
  assert.match(store.driveSync.error, /not a settings file/);
});

test("turning sync on keeps the saved copy and this computer's colours", async () => {
  file = remote({ style: "faded", taskColours: { a: "#d50000" } }, 5);
  store.settings = { syncDrive: true, style: "outline", taskColours: { b: "#4285f4" } };
  store.settingsSavedAt = Date.now();
  await syncSettings({ isFirst: true });

  assert.equal(store.settings.style, "faded");
  assert.deepEqual(Object.keys(JSON.parse(file).settings.taskColours).sort(), ["a", "b"]);
});

test("nothing is sent when Firefox does not allow it", async () => {
  chrome.permissions.getAll = async () => ({ data_collection: ["authenticationInfo"] });
  await syncSettings();

  assert.equal(file, null);
  assert.match(store.driveSync.error, /does not allow/);
});
