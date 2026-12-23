import { dayKey } from "../shared/dates.js";
import { readMoves } from "./move-read.js";
import { readSettings, updateSettings } from "./store.js";
import { syncTasks } from "./sync.js";
import { callTool } from "./tool-api.js";

// Several refusals in a row mean Google or the connection is down, not one odd task.
const GIVE_UP_AFTER = 3;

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
async function forgetIfUnmoved(batch, task) {
  const current = await readTask(task.id).catch(() => null);

  if (!current || current.scheduledDate === batch.today) return;
  batch.moves = batch.moves.filter(({ id }) => id !== task.id);
  await chrome.storage.local.set({ lastMove: batch.moves.length ? batch : null });
}

async function moveOne(batch, task) {
  await record(batch, task);

  const changed = await setDay(task.id, batch.today).catch(async (error) => {
    await forgetIfUnmoved(batch, task);
    throw error;
  });

  if (!task.time || changed.scheduledTime === task.time) return;
  // Moving must not carry on unattended once a time has been lost.
  await updateSettings({ autoMove: false });
  const lost = new Error(`Google changed the time of "${task.title}" (it was ${task.time.slice(0, 5)}), so daily moving is now off.`);

  throw Object.assign(lost, { isLostTime: true });
}

async function moveEach(batch, tasks) {
  const failed = [];
  let inARow = 0;

  for (const task of tasks) {
    try {
      await moveOne(batch, task);
      inARow = 0;
    } catch (error) {
      if (error.isLostTime || ++inARow === GIVE_UP_AFTER) throw error;
      failed.push(`${task.title}: ${error.message}`);
    }
  }
  if (!failed.length) return;

  const partial = new Error(`These tasks did not move. ${failed.join("; ")}`);

  // With some tasks moved, the day counts as done rather than being retried every half hour.
  throw Object.assign(partial, { isPartial: failed.length < tasks.length });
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
    if (error.isPartial) await chrome.storage.local.set({ autoDay: today });
    throw error;
  });
  await chrome.storage.local.set({ autoDay: today });
});

export async function readMoveState() {
  const { lastMove = null, moveError = "" } = await chrome.storage.local.get(["lastMove", "moveError"]);
  const today = dayKey(new Date());

  return { lastMove: lastMove?.today === today ? lastMove : null, moveError, preview: await readMoves(today) };
}
