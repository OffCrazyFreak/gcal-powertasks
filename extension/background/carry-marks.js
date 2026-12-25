import { webIdFrom } from "../shared/calendar-format.js";
import { readCache, readSettings, updateSettings } from "./store.js";

const idOf = (tasks, webId) => webId && Object.keys(tasks).find((id) => tasks[id].webId === webId);

async function readCarried() {
  const { carriedMarks = {} } = await chrome.storage.local.get("carriedMarks");

  return carriedMarks;
}

// Google brings a restarted repeat back as a new task, so its priority and own colour have to follow it.
// Read before the restart, while the old task is still known.
export async function readMarks(webId) {
  const [{ tasks }, { priorities, taskColours }] = await Promise.all([readCache(), readSettings()]);
  const id = idOf(tasks, webId);

  return priorities[id] || taskColours[id] ? { id, priority: priorities[id], colour: taskColours[id] } : null;
}

// Kept in storage, because the new task is only known after the next read and the worker can stop before it.
export async function carryMarks(marks, link) {
  const webId = webIdFrom(link);

  if (marks && webId) await chrome.storage.local.set({ carriedMarks: { ...(await readCarried()), [webId]: marks } });
}

export async function applyMarks() {
  const carried = await readCarried();
  const { tasks } = await readCache();

  for (const [webId, { id: old, priority, colour }] of Object.entries(carried)) {
    const id = idOf(tasks, webId);

    if (!id) continue;
    if (id !== old) {
      await updateSettings({
        ...(priority && { priorities: { [old]: null, [id]: priority } }),
        ...(colour && { taskColours: { [old]: null, [id]: colour } }),
      });
    }
    delete carried[webId];
  }
  await chrome.storage.local.set({ carriedMarks: carried });
}
