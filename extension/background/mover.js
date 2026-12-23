import { dayKey } from "../shared/dates.js";
import { forgetIfRevoked } from "./auth.js";
import { readMoves } from "./move-read.js";
import { readSettings, updateSettings } from "./store.js";
import { syncTasks } from "./sync.js";
import { callTool } from "./tool-api.js";

// This many refusals and no success means Google or the connection is down, not one odd task.
const GIVE_UP_AFTER = 3;
const TRIES_A_DAY = 3;

let queue = Promise.resolve();

// One change at a time, so a shortcut press, the daily run and Undo cannot cross.
function inTurn(work) {
  const next = queue.then(work);

  queue = next.catch(() => {});

  return next;
}

async function readTask(id) {
  const answer = await callTool("get_task", { taskId: id });

  return answer.task ?? answer;
}

async function setDay(id, day) {
  const answer = await callTool("update_task", { taskId: id, scheduledDate: day });

  return answer.task ?? answer;
}

// A second run on the same day adds to the first, so Undo still covers both.
async function startBatch(today, older) {
  const { lastMove } = await chrome.storage.local.get("lastMove");
  const moves = lastMove?.today === today ? lastMove.moves : [];

  return { at: Date.now(), today, moves: [...moves], older };
}

// Saved before the change, because the worker can be stopped at any moment.
async function record(batch, task) {
  const { firstDays = {} } = await chrome.storage.local.get("firstDays");

  if (!batch.moves.some(({ id }) => id === task.id)) batch.moves.push(task);
  firstDays[task.webId] ??= task.from;
  await chrome.storage.local.set({ lastMove: batch, firstDays });
}

// A refused change leaves the task where it was, so it is taken off the list again.
// An answer can also be lost after the change, and then the task as it is now is returned.
async function movedDespite(batch, task, error) {
  const current = await readTask(task.id).catch(() => null);

  if (current?.scheduledDate === batch.today) return current;
  if (current) {
    batch.moves = batch.moves.filter(({ id }) => id !== task.id);
    await chrome.storage.local.set({ lastMove: batch.moves.length ? batch : null });
  }
  throw error;
}

// Moving must not carry on unattended once a time has been lost.
async function checkTime(task, changed) {
  if (!task.time || changed.scheduledTime === task.time) return;

  await updateSettings({ autoMove: false });
  const lost = new Error(`Google changed the time of "${task.title}" (it was ${task.time.slice(0, 5)}), so daily moving is now off.`);

  throw Object.assign(lost, { isLostTime: true });
}

async function moveOne(batch, task) {
  await record(batch, task);

  try {
    await checkTime(task, await setDay(task.id, batch.today));
  } catch (error) {
    if (error.isLostTime) throw error;
    await checkTime(task, await movedDespite(batch, task, error));
  }
}

async function moveEach(batch, tasks) {
  const failed = [];
  let moved = 0;

  for (const task of tasks) {
    try {
      await moveOne(batch, task);
      moved += 1;
    } catch (error) {
      if (error.isLostTime || error.isSignedOut) throw error;
      failed.push(`${task.title}: ${error.message}`);
      if (!moved && failed.length === GIVE_UP_AFTER) break;
    }
  }
  if (!failed.length) return;

  const partial = new Error(`These tasks did not move. ${failed.join("; ")}`);

  throw Object.assign(partial, { isPartial: moved > 0 });
}

// A task Google keeps refusing must not be retried every half hour all day.
async function countPartialRun(today) {
  const { partialRuns } = await chrome.storage.local.get("partialRuns");
  const count = partialRuns?.day === today ? partialRuns.count + 1 : 1;

  await chrome.storage.local.set({ partialRuns: { day: today, count }, ...(count === TRIES_A_DAY && { autoDay: today }) });
}

async function move() {
  const today = dayKey(new Date());
  let hasMoved = false;

  try {
    const { moves, older } = await readMoves(today);
    const batch = await startBatch(today, older.length);

    hasMoved = moves.length > 0;
    await moveEach(batch, moves);
    await chrome.storage.local.set({ moveError: "" });
  } catch (error) {
    await chrome.storage.local.set({ moveError: error.message });
    throw error;
  } finally {
    if (hasMoved) await syncTasks().catch(() => {});
    await forgetIfRevoked();
  }
}

async function undoOne(task, today, firstDays) {
  const { scheduledDate, completed, deleted } = await readTask(task.id);

  // A task changed since the move stays as it is now.
  if (scheduledDate !== today || completed || deleted) return;
  await setDay(task.id, task.from);
  if (firstDays[task.webId] === task.from) delete firstDays[task.webId];
}

async function undo() {
  const { lastMove, firstDays = {} } = await chrome.storage.local.get(["lastMove", "firstDays"]);

  if (!lastMove) return;
  // Marks the day as handled first, so the daily run does not move them straight back.
  await chrome.storage.local.set({ autoDay: dayKey(new Date()) });

  const failed = [];
  let failure = "";

  for (const task of lastMove.moves) {
    await undoOne(task, lastMove.today, firstDays).catch((error) => {
      failed.push(task);
      failure = `Some tasks could not be put back: ${error.message}`;
    });
  }
  await chrome.storage.local.set({
    lastMove: failed.length ? { ...lastMove, moves: failed } : null,
    firstDays,
    moveError: failure,
  });
  await syncTasks().catch(() => {});
  await forgetIfRevoked();
}

export const moveNow = () => inTurn(move);

export const undoMove = () => inTurn(undo);

// The checks wait their turn too, or a run queued behind Undo would move everything back.
export const moveIfDue = () => inTurn(async () => {
  const [{ autoMove }, { autoDay, refreshToken }] = await Promise.all([
    readSettings(),
    chrome.storage.local.get(["autoDay", "refreshToken"]),
  ]);
  const today = dayKey(new Date());

  if (!autoMove || !refreshToken || autoDay === today) return;
  await move().catch(async (error) => {
    if (error.isPartial) await countPartialRun(today);
    throw error;
  });
  await chrome.storage.local.set({ autoDay: today });
});

export async function readMoveState() {
  const { lastMove = null, moveError = "" } = await chrome.storage.local.get(["lastMove", "moveError"]);
  const today = dayKey(new Date());

  return { lastMove: lastMove?.today === today ? lastMove : null, moveError, preview: await readMoves(today) };
}
