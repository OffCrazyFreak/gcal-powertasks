import { idForms } from "../shared/calendar-format.js";
import { dayKey, firstDayOf } from "../shared/dates.js";
import { summarise } from "../shared/progress.js";
import { addNewLists, applyPatch, LOCAL_ONLY, normaliseSettings } from "../shared/settings.js";

let lastWrite = Promise.resolve();

// Two quick changes would otherwise read the same old settings and lose one of them.
function changeSettings(change) {
  const write = lastWrite.then(async () => {
    const settings = change(await readSettings());

    await chrome.storage.local.set({ settings });
  });

  lastWrite = write.catch(() => {});

  return write;
}

export async function readSettings() {
  const { settings } = await chrome.storage.local.get("settings");

  return normaliseSettings(settings);
}

// Stamped only for a person's own changes, so a fresh install never overwrites the copy in Drive.
const stamp = () => chrome.storage.local.set({ settingsSavedAt: Date.now() });

export async function updateSettings(patch) {
  await changeSettings((settings) => applyPatch(settings, patch));
  if (Object.keys(patch).some((field) => !LOCAL_ONLY.includes(field))) await stamp();
}

export async function replaceSettings(next, lists) {
  await changeSettings(() => addNewLists(next, lists));
  await stamp();
}

// Takes settings saved elsewhere; lists that copy does not know keep their place here.
export async function adoptSettings(remote, savedAt) {
  await changeSettings((settings) => normaliseSettings({
    ...remote,
    ...Object.fromEntries(LOCAL_ONLY.map((field) => [field, settings[field]])),
    lists: { ...settings.lists, ...remote.lists },
  }));
  await chrome.storage.local.set({ settingsSavedAt: savedAt });
}

export function rememberLists(lists) {
  return changeSettings((settings) => addNewLists(settings, lists));
}

export async function readCache() {
  const { lists = [], tasks = {}, sync = {} } = await chrome.storage.local.get(["lists", "tasks", "sync"]);

  return { lists, tasks, sync };
}

// Older saves hold the day alone; a date changed by hand since the move drops the note.
function sinceFor(noted, due) {
  const day = firstDayOf(noted);
  const isStillThere = !noted?.to || noted.to === due;

  return day < due && isStillThere ? day : "";
}

export async function readPageData() {
  const [{ tasks, sync }, settings, { firstDays = {} }] = await Promise.all([
    readCache(), readSettings(), chrome.storage.local.get("firstDays"),
  ]);

  return {
    settings,
    isRead: Boolean(sync.fullAt),
    // Titles stay out of the page: matching by title happens in the background.
    tasks: Object.entries(tasks).map(([id, { list, due, deadline, done, webId }]) => ({
      id, list, due, deadline, done, forms: idForms(id, webId),
      since: settings.showFirstDay && !done ? sinceFor(firstDays[webId], due) : "",
    })),
  };
}

export async function readOverview() {
  const [{ lists, tasks, sync }, settings, { refreshToken, isAccessRemoved, driveSync = {} }] = await Promise.all([
    readCache(),
    readSettings(),
    chrome.storage.local.get(["refreshToken", "isAccessRemoved", "driveSync"]),
  ]);
  const open = Object.values(tasks).filter((task) => !task.done);

  return {
    settings,
    sync,
    driveSync,
    isConnected: Boolean(refreshToken),
    isAccessRemoved: Boolean(isAccessRemoved),
    lists: lists.map(({ id, title }) => ({ id, title, open: open.filter(({ list }) => list === id).length })),
    progress: summarise(Object.values(tasks), dayKey(new Date())),
  };
}
