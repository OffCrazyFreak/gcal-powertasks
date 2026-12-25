import { webIdFrom } from "../shared/calendar-format.js";
import { readCache, readSettings, updateSettings } from "./store.js";

// Google brings a restarted repeat back as a new task, so its priority and own colour have to follow it.
// `restarts` holds, by the new task's web id, the id the old one had, until a read knows the new task.
async function readRestarts() {
  const { restarts = {} } = await chrome.storage.local.get("restarts");

  return restarts;
}

let lastWrite = Promise.resolve();

// Reads finish at any time, so two changes could otherwise start from the same old copy.
// A failure here must never stop a move, an Undo or a read.
function inTurn(work) {
  lastWrite = lastWrite.then(work).catch(() => {});

  return lastWrite;
}

// Asked before the restart, while the old task is still known. A second restart may come before any read.
export async function markedIdOf(webId) {
  if (!webId) return "";

  const [{ tasks }, restarts] = await Promise.all([readCache(), readRestarts()]);

  return restarts[webId] ?? Object.keys(tasks).find((id) => tasks[id].webId === webId) ?? "";
}

export async function noteRestart(id, from, link) {
  const webId = webIdFrom(link);

  if (!id || !webId) return;
  await inTurn(async () => {
    const { [from]: done, ...rest } = await readRestarts();

    await chrome.storage.local.set({ restarts: { ...rest, [webId]: id } });
  });
}

async function moveMarks(old, id) {
  const { priorities, taskColours } = await readSettings();
  // What was picked on the new task meanwhile stays.
  const marks = (chosen) => ({ [old]: null, ...(chosen[old] && !chosen[id] && { [id]: chosen[old] }) });

  if (priorities[old] || taskColours[old]) await updateSettings({ priorities: marks(priorities), taskColours: marks(taskColours) });
}

export function carryMarks() {
  return inTurn(async () => {
    const restarts = await readRestarts();

    if (!Object.keys(restarts).length) return;

    const { tasks } = await readCache();

    for (const [webId, old] of Object.entries(restarts)) {
      const id = Object.keys(tasks).find((known) => known !== old && tasks[known].webId === webId);

      if (!id) continue;
      await moveMarks(old, id);
      delete restarts[webId];
    }
    await chrome.storage.local.set({ restarts });
  });
}
