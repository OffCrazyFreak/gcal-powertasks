import { maySendSettings } from "../shared/data-consent.js";
import { exportSettings, importSettings } from "../shared/settings-file.js";
import { getAccessToken } from "./auth.js";
import { adoptSettings, readSettings, readStamp } from "./store.js";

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
  const query = new URLSearchParams({ spaces: "appDataFolder", q: `name='${NAME}'`, fields: "files(id)", orderBy: "modifiedTime desc" });
  const { files } = await (await call(`${FILES}?${query}`)).json();

  return files[0]?.id;
}

async function readRemote(id) {
  const text = await (await call(`${FILES}/${id}?alt=media`)).text();
  const settings = importSettings(text);
  const { settings: raw, savedAt = 0 } = JSON.parse(text);

  return { settings, fields: Object.keys(raw), raw, savedAt };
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

// Fields a newer version saved, which this one does not know, stay in the file.
async function upload(id, remote, savedAt) {
  const local = JSON.parse(exportSettings(await readSettings()));

  await writeRemote(id, JSON.stringify({ ...local, settings: { ...remote?.raw, ...local.settings }, savedAt }));
}

// The newer side wins as a whole: settings are small and rarely changed in two places at once.
// The first time, the copy already in Drive wins, so turning sync on never wipes it.
async function sync(isFirst) {
  if (!(await readSettings()).syncDrive) return;
  if (!(await maySendSettings())) throw new Error("Firefox does not allow sending your settings. Allow it under PowerTasks' permissions in about:addons.");

  // Read before the settings, so a change made meanwhile is never marked as sent.
  const since = await readStamp();
  const id = await findFile();
  const remote = id ? await readRemote(id) : null;

  if (remote && isFirst) {
    const savedAt = Math.max(Date.now(), remote.savedAt + 1);

    await adoptSettings(remote, { savedAt, since, keepColours: true });

    return upload(id, remote, savedAt);
  }
  if (remote && remote.savedAt > since) return adoptSettings(remote, { savedAt: remote.savedAt, since });
  if (remote?.savedAt === since) return;

  const savedAt = since || Date.now();

  await upload(id, remote, savedAt);
  if (!since && !(await readStamp())) await chrome.storage.local.set({ settingsSavedAt: savedAt });
}

let queue = Promise.resolve();

export function syncSettings({ isFirst = false } = {}) {
  const next = queue.then(() => sync(isFirst)).then(
    () => chrome.storage.local.set({ driveSync: { at: Date.now(), error: "" } }),
    (error) => chrome.storage.local.set({ driveSync: { error: error.message } }),
  );

  queue = next.catch(() => {});

  return next;
}
