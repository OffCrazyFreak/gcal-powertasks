import { webIdFrom } from "../shared/calendar-format.js";
import { dayKey, daysBetween, firstDayOf, shiftDay } from "../shared/dates.js";
import { forgetIfRevoked } from "./auth.js";
import { markedIdOf, noteRestart } from "./carry-marks.js";
import { checkInterrupted, checkTime, expectTime, forgetCheck, isOutage, linkOf, readTask, setDay } from "./move-checks.js";
import { readMoves } from "./move-read.js";
import { forgetPreview } from "./move-state.js";
import { undo } from "./move-undo.js";
import { paceWrite } from "./write-pace.js";
import { readCache, readSettings } from "./store.js";
import { syncTasks } from "./sync.js";

// This many refusals and no success means Google or the connection is down, not one odd task.
const GIVE_UP_AFTER = 3;
const TRIES_A_DAY = 3;

// A second run on the same day adds to the first, so Undo still covers both.
async function startBatch(today, older) {
  const { lastMove } = await chrome.storage.local.get("lastMove");
  const moves = lastMove?.today === today ? lastMove.moves : [];

  const { moveDeadline } = await readSettings();

  return { at: Date.now(), today, moves: [...moves], older, moveDeadline };
}

// Saved before the change, because the worker can be stopped at any moment.
async function record(batch, task) {
  const earlier = batch.moves.find(({ id }) => id === task.id);

  // A second move keeps where the first began, and remembers what it set last.
  if (earlier) earlier.movedDeadline = task.movedDeadline;
  else batch.moves.push(task);
  await chrome.storage.local.set({ lastMove: batch });
}

// `to` tells a later, manual change of date apart from the move.
async function noteFirstDay(batch, task) {
  const { firstDays = {} } = await chrome.storage.local.get("firstDays");

  const noted = firstDays[task.webId];
  // A date changed by hand since the last move starts the count again.
  const isSameRun = noted && (!noted.to || noted.to === task.from);

  firstDays[task.webId] = { from: isSameRun ? firstDayOf(noted) : task.from, to: batch.today };
  await chrome.storage.local.set({ firstDays });
}

// A refused change leaves the task where it was, so it is taken off the list again.
// An answer can also be lost after the change, and then the task as it is now is returned.
async function movedDespite(batch, task, error) {
  const current = await readTask(task.id).catch(() => null);

  if (current?.scheduledDate === batch.today) return current;
  if (current) {
    batch.moves = batch.moves.filter(({ id }) => id !== task.id);
    await chrome.storage.local.set({ lastMove: batch.moves.length ? batch : null });
    await forgetCheck(task.id);
  }
  throw error;
}

// The deadline keeps its distance from the planned day.
function shiftedDeadline({ today, moveDeadline }, { from, deadline }) {
  return moveDeadline && deadline ? shiftDay(deadline, daysBetween(from, today)) : "";
}

// A restarted repeat comes back under a new id, so it is saved for Undo only once Google names it.
// A lost answer leaves it out: which task is the new one could only be guessed.
async function restartOne(batch, task) {
  const marked = await markedIdOf(task.webId);
  const changed = await setDay(task.id, batch.today, "", true);
  const link = await linkOf(changed);
  // Undo looks for the marks under the new link.
  const restarted = { ...task, id: changed.id, webId: webIdFrom(link) || task.webId };

  await noteRestart(marked, task.webId, link);
  await record(batch, restarted);
  await checkTime(restarted, changed);
}

async function moveOne(batch, task) {
  if (task.isSeries) return restartOne(batch, task);

  const movedDeadline = shiftedDeadline(batch, task);

  // Undo puts back only what the move changed.
  task.movedDeadline = movedDeadline;
  await record(batch, task);
  await expectTime(task);

  const changed = await setDay(task.id, batch.today, movedDeadline).catch((error) => movedDespite(batch, task, error));

  await forgetCheck(task.id);
  await checkTime(task, changed);
  await noteFirstDay(batch, task);
}

async function moveEach(batch, tasks) {
  const failed = [];
  const errors = [];
  let moved = 0;

  for (const task of tasks) {
    await paceWrite();
    try {
      await moveOne(batch, task);
      moved += 1;
    } catch (error) {
      if (error.isLostTime || error.isSignedOut) throw error;
      failed.push(`${task.title}: ${error.message}`);
      errors.push(error);
      if (!moved && failed.length === GIVE_UP_AFTER) break;
    }
  }
  if (!failed.length) return;

  const partial = new Error(`These tasks did not move. ${failed.join("; ")}`);

  // A run with refusals counts towards the daily cap.
  throw Object.assign(partial, { isPartial: moved > 0 || !errors.every(isOutage) });
}

// A task Google keeps refusing must not be retried every half hour all day.
async function countPartialRun(today) {
  const { partialRuns } = await chrome.storage.local.get("partialRuns");
  const count = partialRuns?.day === today ? partialRuns.count + 1 : 1;

  await chrome.storage.local.set({ partialRuns: { day: today, count }, ...(count >= TRIES_A_DAY && { autoDay: today }) });
}

async function move() {
  const today = dayKey(new Date());
  let hasMoved = false;

  try {
    await checkInterrupted();
    // Lists and tasks may be hours old, as only an open Calendar tab reads them.
    await syncTasks().catch(async (error) => {
      if (!(await readCache()).sync.fullAt) throw error;
    });
    const { moves, older } = await readMoves(today);
    const batch = await startBatch(today, older.length);

    hasMoved = moves.length > 0;
    await moveEach(batch, moves);
    await chrome.storage.local.set({ moveError: "" });
  } catch (error) {
    await chrome.storage.local.set({ moveError: error.message });
    throw error;
  } finally {
    if (hasMoved) await syncTasks({ isForced: true }).catch(() => {});
    await forgetPreview();
    await forgetIfRevoked();
  }
}

let queue = Promise.resolve();

// One change at a time, so a shortcut press, the daily run and Undo cannot cross.
function inTurn(work) {
  const next = queue.then(work);

  queue = next.catch(() => {});

  return next;
}

export const moveNow = () => inTurn(move);

export const undoMove = () => inTurn(undo);

// The checks wait their turn too, or a run queued behind Undo would move everything back.
export const moveIfDue = () => inTurn(async () => {
  const [{ autoMove, skipWeekends, moveHour }, { autoDay, refreshToken }] = await Promise.all([
    readSettings(),
    chrome.storage.local.get(["autoDay", "refreshToken"]),
  ]);
  const today = dayKey(new Date());

  const now = new Date();
  const isWaiting = (skipWeekends && [0, 6].includes(now.getDay())) || now.getHours() < moveHour;

  if (!autoMove || !refreshToken || autoDay === today || isWaiting) return;
  await move().catch(async (error) => {
    if (error.isPartial) await countPartialRun(today);
    throw error;
  });
  await chrome.storage.local.set({ autoDay: today });
});
