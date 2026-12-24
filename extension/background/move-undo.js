import { dayKey, firstDayOf } from "../shared/dates.js";
import { forgetIfRevoked } from "./auth.js";
import { checkTime, readTask, setDay } from "./move-checks.js";
import { forgetPreview } from "./move-state.js";
import { syncTasks } from "./sync.js";

// Returns what to tell the user when the task went back but lost its time.
async function undoOne(task, today, firstDays) {
  const { scheduledDate, scheduledTime, completed, deleted } = await readTask(task.id);

  // A task changed since the move stays as it is now.
  if (scheduledDate !== today || completed || deleted) return "";

  const changed = await setDay(task.id, task.from);

  if (firstDayOf(firstDays[task.webId]) === task.from) delete firstDays[task.webId];

  return checkTime({ title: task.title, time: scheduledTime }, changed).then(() => "", (error) => error.message);
}

export async function undo() {
  const { lastMove, firstDays = {} } = await chrome.storage.local.get(["lastMove", "firstDays"]);

  if (!lastMove) return;
  // Marks the day as handled first, so the daily run does not move them straight back.
  await chrome.storage.local.set({ autoDay: dayKey(new Date()) });

  const failed = [];
  let failure = "";

  for (const task of lastMove.moves) {
    try {
      failure = (await undoOne(task, lastMove.today, firstDays)) || failure;
    } catch (error) {
      failed.push(task);
      failure = `Some tasks could not be put back: ${error.message}`;
    }
  }
  await chrome.storage.local.set({
    lastMove: failed.length ? { ...lastMove, moves: failed } : null,
    firstDays,
    moveError: failure,
  });
  await syncTasks({ isForced: true }).catch(() => {});
  await forgetPreview();
  await forgetIfRevoked();
}
