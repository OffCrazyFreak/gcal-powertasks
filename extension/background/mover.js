import { dayKey, daysBetween, firstDayOf, shiftDay } from "../shared/dates.js";
import { forgetIfRevoked } from "./auth.js";
import { checkInterrupted, checkTime, expectTime, findRestarted, forgetCheck, readTask, setDay } from "./move-checks.js";
import { readMoves } from "./move-read.js";
import { forgetPreview } from "./move-state.js";
import { undo } from "./move-undo.js";
import { readCache, readSettings } from "./store.js";
import { syncTasks } from "./sync.js";

// This many refusals and no success means Google or the connection is down, not one odd task.
const GIVE_UP_AFTER = 3;
const TRIES_A_DAY = 3;
// Google allows 30 changes a minute, so a long run slows down before it gets there.
const BURST = 25;
const WRITE_GAP_MS = 2100;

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

// A restarted repeat comes back under a new id, which Undo needs.
async function adoptNewCopy(batch, task, changed) {
  // The saved entry is an older object when this is a second run.
  const saved = batch.moves.find(({ id }) => id === task.id);

  if (saved) saved.id = changed.id;
  task.id = changed.id;
  await chrome.storage.local.set({ lastMove: batch });
}

// A refused change leaves the task where it was, so it is taken off the list again.
// An answer can also be lost after the change, and then the task as it is now is returned.
async function movedDespite(batch, task, error) {
  let current = await readTask(task.id).catch(() => null);

  // A restart that went through leaves no task under the old id.
  if (task.isSeries && (!current || current.deleted)) current = await findRestarted(task, batch.today).catch(() => null);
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

async function moveOne(batch, task) {
  const movedDeadline = shiftedDeadline(batch, task);

  // Undo puts back only what the move changed.
  task.movedDeadline = movedDeadline;
  await record(batch, task);
  await expectTime(task);

  const changed = await setDay(task.id, batch.today, movedDeadline, task.isSeries)
    .catch((error) => movedDespite(batch, task, error));

  await forgetCheck(task.id);
  if (task.isSeries) await adoptNewCopy(batch, task, changed);
  await checkTime(task, changed);
  // A restarted repeat begins today, so it did not come from another day.
  if (!task.isSeries) await noteFirstDay(batch, task);
}

// Offline, over the limit or a server fault: worth another try later, however often.
const isOutage = (error) => error instanceof TypeError || error.status === 429 || error.status >= 500;

async function moveEach(batch, tasks) {
  const failed = [];
  const errors = [];
  let moved = 0;

  for (const [index, task] of tasks.entries()) {
    if (index >= BURST) await new Promise((resolve) => setTimeout(resolve, WRITE_GAP_MS));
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
