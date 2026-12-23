import { dayKey } from "../shared/dates.js";
import { readMoves } from "./move-read.js";
import { readSettings } from "./store.js";
import { syncTasks } from "./sync.js";
import { callTool } from "./tool-api.js";

let queue = Promise.resolve();

// One change at a time, so a shortcut press and the daily run cannot move a task twice.
function inTurn(work) {
  const next = queue.then(work);

  queue = next.catch(() => {});

  return next;
}

async function setDay(id, day) {
  const answer = await callTool("update_task", { taskId: id, scheduledDate: day });

  return answer.task ?? answer;
}

async function remember(batch) {
  const { firstDays = {} } = await chrome.storage.local.get("firstDays");

  for (const { webId, from } of batch.moves) firstDays[webId] ??= from;
  await chrome.storage.local.set({ lastMove: batch, firstDays });
}

async function move() {
  const today = dayKey(new Date());
  const { moves, older } = await readMoves(today);
  const batch = { at: Date.now(), today, moves: [], older: older.length };
  let failure = "";

  try {
    for (const task of moves) {
      const changed = await setDay(task.id, today);

      batch.moves.push(task);
      if (task.time && changed.scheduledTime !== task.time) {
        throw new Error(`Google changed the time of "${task.title}", so moving stopped. Undo puts the day back.`);
      }
    }
  } catch (error) {
    failure = error.message;
    throw error;
  } finally {
    await chrome.storage.local.set({ moveError: failure });
    // A run with nothing to move keeps the earlier Undo.
    if (batch.moves.length) await remember(batch);
    if (batch.moves.length) await syncTasks().catch(() => {});
  }
}

export const moveNow = () => inTurn(move);

export const undoMove = () => inTurn(async () => {
  const { lastMove, firstDays = {} } = await chrome.storage.local.get(["lastMove", "firstDays"]);

  if (!lastMove) return;

  for (const task of lastMove.moves) {
    const current = await callTool("get_task", { taskId: task.id });
    const { scheduledDate, completed, deleted } = current.task ?? current;

    // A task changed since the move stays as it is now.
    if (scheduledDate !== lastMove.today || completed || deleted) continue;
    await setDay(task.id, task.from);
    if (firstDays[task.webId] === task.from) delete firstDays[task.webId];
  }
  // Also marks the day as handled, so the daily run does not move them straight back.
  await chrome.storage.local.set({ lastMove: null, firstDays, autoDay: dayKey(new Date()), moveError: "" });
  await syncTasks().catch(() => {});
});

export async function moveIfDue() {
  const [{ autoMove }, { autoDay, refreshToken }] = await Promise.all([
    readSettings(),
    chrome.storage.local.get(["autoDay", "refreshToken"]),
  ]);
  const today = dayKey(new Date());

  if (!autoMove || !refreshToken || autoDay === today) return;
  await moveNow();
  await chrome.storage.local.set({ autoDay: today });
}

export async function readMoveState() {
  const { lastMove = null, moveError = "" } = await chrome.storage.local.get(["lastMove", "moveError"]);
  const today = dayKey(new Date());

  return { lastMove: lastMove?.today === today ? lastMove : null, moveError, preview: await readMoves(today) };
}
