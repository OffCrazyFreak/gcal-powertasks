import { exportSettings, importSettings } from "../shared/settings-file.js";
import { getAccessToken } from "./auth.js";
import { adoptSettings, readSettings } from "./store.js";

const FILES = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
const NAME = "powertasks-settings.json";

async function call(url, { headers, ...options } = {}) {
  const token = await getAccessToken();
  const response = await fetch(url, { ...options, headers: { Authorization: `Bearer ${token}`, ...headers } });

  if (!response.ok) throw new Error(`Google Drive answered ${response.status}.`);

  return response;
}

// The app's own hidden folder: nothing else in the user's Drive can be seen.
async function findFile() {
  const query = new URLSearchParams({ spaces: "appDataFolder", q: `name='${NAME}'`, fields: "files(id)" });
  const { files } = await (await call(`${FILES}?${query}`)).json();

  return files[0]?.id;
}

async function readRemote(id) {
  const text = await (await call(`${FILES}/${id}?alt=media`)).text();

  return { settings: importSettings(text), savedAt: JSON.parse(text).savedAt ?? 0 };
}

async function writeRemote(id, content) {
  if (id) {
    return call(`${UPLOAD}/${id}?uploadType=media`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: content });
  }

  const about = JSON.stringify({ name: NAME, parents: ["appDataFolder"] });
  const part = (body) => `--powertasks\r\nContent-Type: application/json\r\n\r\n${body}\r\n`;

  return call(`${UPLOAD}?uploadType=multipart`, {
    method: "POST",
    headers: { "Content-Type": "multipart/related; boundary=powertasks" },
    body: `${part(about)}${part(content)}--powertasks--`,
  });
}

// The newer side wins as a whole: settings are small and rarely changed in two places at once.
async function sync() {
  const settings = await readSettings();

  if (!settings.syncDrive) return;

  const { settingsSavedAt = 0 } = await chrome.storage.local.get("settingsSavedAt");
  const id = await findFile();
  const remote = id ? await readRemote(id) : null;

  if (remote && remote.savedAt > settingsSavedAt) return adoptSettings(remote.settings, remote.savedAt);
  if (remote?.savedAt === settingsSavedAt) return;

  const savedAt = settingsSavedAt || Date.now();

  await writeRemote(id, JSON.stringify({ ...JSON.parse(exportSettings(settings)), savedAt }));
  await chrome.storage.local.set({ settingsSavedAt: savedAt });
}

let queue = Promise.resolve();

export function syncSettings() {
  const next = queue.then(sync).then(
    () => chrome.storage.local.set({ driveSync: { at: Date.now(), error: "" } }),
    (error) => chrome.storage.local.set({ driveSync: { error: error.message } }),
  );

  queue = next.catch(() => {});

  return next;
}
