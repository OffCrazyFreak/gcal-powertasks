import { webIdFrom } from "../shared/calendar-format.js";
import { readCache, readSettings, updateSettings } from "./store.js";

let lastWrite = Promise.resolve();

// Reads finish at any time, so two changes could otherwise start from the same old copy.
// A failure here must never stop a move, an Undo or a read.
function changeCarried(change) {
  lastWrite = lastWrite.then(async () => {
    const { carriedMarks = {} } = await chrome.storage.local.get("carriedMarks");

    await change(carriedMarks);
    await chrome.storage.local.set({ carriedMarks });
  }).catch(() => {});

  return lastWrite;
}

// Google brings a restarted repeat back as a new task, so its priority and own colour have to follow it.
// Read before the restart, while the old task is still known.
export async function readMarks(webId) {
  const [{ tasks }, { priorities, taskColours }, { carriedMarks = {} }] = await Promise.all([
    readCache(), readSettings(), chrome.storage.local.get("carriedMarks"),
  ]);
  const id = webId && Object.keys(tasks).find((known) => tasks[known].webId === webId);

  if (priorities[id] || taskColours[id]) return { id, priority: priorities[id], colour: taskColours[id] };

  // Restarted again before the new task was read.
  return carriedMarks[webId] ?? null;
}

// Kept in storage until a read knows the new task, however long that takes.
export async function carryMarks(marks, from, link) {
  const webId = webIdFrom(link);

  if (!marks || !webId) return;
  await changeCarried((carried) => {
    delete carried[from];
    carried[webId] = marks;
  });
}

export async function applyMarks() {
  await changeCarried(async (carried) => {
    if (!Object.keys(carried).length) return;

    const [{ tasks }, { priorities, taskColours }] = await Promise.all([readCache(), readSettings()]);

    for (const [webId, { id: old, priority, colour }] of Object.entries(carried)) {
      const id = Object.keys(tasks).find((known) => known !== old && tasks[known].webId === webId);

      if (!id) continue;
      // What was picked on the new task meanwhile stays.
      await updateSettings({
        priorities: { [old]: null, ...(priority && !priorities[id] && { [id]: priority }) },
        taskColours: { [old]: null, ...(colour && !taskColours[id] && { [id]: colour }) },
      });
      delete carried[webId];
    }
  });
}
