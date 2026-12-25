import { dayKey, firstDayOf } from "../shared/dates.js";
import { forgetIfRevoked } from "./auth.js";
import { markedIdOf, noteRestart } from "./carry-marks.js";
import { checkTime, expectTime, forgetCheck, isOutage, linkOf, readTask, setDay } from "./move-checks.js";
import { forgetPreview } from "./move-state.js";
import { syncTasks } from "./sync.js";
import { paceWrite } from "./write-pace.js";

// Returns what to tell the user when the task went back but lost its time.
async function undoOne(task, today, firstDays) {
  const { scheduledDate, scheduledTime, deadlineDate, completed, deleted } = await readTask(task.id);

  // A task changed since the move stays as it is now.
  if (scheduledDate !== today || completed || deleted) return "";

  const expected = { id: task.id, title: task.title, time: scheduledTime };

  // Undoing a restart retires this id, so a check saved under it could never be done.
  if (!task.isSeries) await expectTime(expected);

  // A deadline changed by hand since the move stays.
  const deadline = task.movedDeadline && deadlineDate === task.movedDeadline ? task.deadline : "";
  const marked = task.isSeries ? await markedIdOf(task.webId) : "";
  const changed = await setDay(task.id, task.from, deadline, task.isSeries);

  if (marked) await noteRestart(marked, task.webId, await linkOf(changed));

  const noted = firstDays[task.webId];

  await forgetCheck(task.id);
  if (firstDayOf(noted) === task.from) delete firstDays[task.webId];
  else if (noted?.to) noted.to = task.from;

  return checkTime(expected, changed).then(() => "", (error) => error.message);
}

export async function undo() {
  const { lastMove, firstDays = {} } = await chrome.storage.local.get(["lastMove", "firstDays"]);

  if (!lastMove) return;
  // Marks the day as handled first, so the daily run does not move them straight back.
  await chrome.storage.local.set({ autoDay: dayKey(new Date()) });

  const failed = [];
  let failure = "";

  for (const [index, task] of lastMove.moves.entries()) {
    await paceWrite();
    try {
      const lost = await undoOne(task, lastMove.today, firstDays);

      // Stops at the first lost time, rather than repeat it on every task.
      if (lost) {
        failed.push(...lastMove.moves.slice(index + 1));
        failure = lost;
        break;
      }
    } catch (error) {
      // A restart is only worth trying again after an outage: otherwise its id may be gone for good.
      if (!task.isSeries || isOutage(error)) failed.push(task);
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
