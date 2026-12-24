import { isPriority } from "../shared/priority.js";
import { getAccessToken } from "./auth.js";
import { checkTime, setDay } from "./move-checks.js";
import { forgetPreview } from "./move-state.js";
import { readCache, updateSettings } from "./store.js";
import { syncTasks } from "./sync.js";
import { deleteTask, insertTask, moveToList, patchTask } from "./tasks-api.js";
import { findToolTask } from "./tool-find.js";

// Google allows 30 changes a minute, so a long run slows down before it gets there.
const BURST = 25;
const WRITE_GAP_MS = 2100;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const dueOf = (day) => `${day}T00:00:00.000Z`;

// Writing a day through the public API drops the time, so a dated task goes through the tool server.
async function changeDay(task, day, token) {
  if (!task.due) return patchTask(task.list, task.id, { due: dueOf(day) }, token);

  const found = await findToolTask(task);
  const changed = await setDay(found.id, day);

  return checkTime({ title: task.title, time: found.scheduledTime }, changed);
}

// Each change returns how to take it back.
const CHANGES = {
  done: async (task, value, token) => {
    await patchTask(task.list, task.id, { status: "completed" }, token);

    return { id: task.id, action: "reopen" };
  },
  reopen: async (task, value, token) => {
    await patchTask(task.list, task.id, { status: "needsAction" }, token);

    return { id: task.id, action: "done" };
  },
  date: async (task, day, token) => {
    if (!DAY.test(day)) throw new Error("That is not a date.");
    await changeDay(task, day, token);

    return task.due && { id: task.id, action: "date", value: task.due };
  },
  list: async (task, list, token) => {
    await moveToList(task.list, task.id, list, token);

    return { id: task.id, action: "list", value: task.list };
  },
  delete: async (task, value, token) => {
    await deleteTask(task.list, task.id, token);
  },
};

async function refreshViews() {
  await forgetPreview();
  await syncTasks({ isForced: true }).catch(() => {});
}

async function apply(steps) {
  const token = await getAccessToken();
  const undo = [];
  const failed = [];

  for (const [index, { id, action, value }] of steps.entries()) {
    if (index >= BURST) await new Promise((resolve) => setTimeout(resolve, WRITE_GAP_MS));

    // Read each time, as the sync that follows a change can alter what is saved.
    const task = (await readCache()).tasks[id];

    if (!task) continue;
    try {
      const back = await CHANGES[action]({ ...task, id }, value, token);

      if (back) undo.push(back);
    } catch (error) {
      failed.push(`${task.title}: ${error.message}`);
      // A lost time must not be repeated on every task.
      if (error.isLostTime) break;
    }
  }
  await refreshViews();

  return { undo, failed: failed.join("; ") };
}

let queue = Promise.resolve();

export function changeTasks({ ids, action, value }) {
  if (!Object.hasOwn(CHANGES, action) || !Array.isArray(ids)) throw new Error("That is not a change.");

  const next = queue.then(() => apply(ids.map((id) => ({ id, action, value }))));

  queue = next.catch(() => {});

  return next;
}

export function undoChanges({ steps }) {
  const next = queue.then(() => apply(steps.filter(({ action }) => action !== "delete" && Object.hasOwn(CHANGES, action))));

  queue = next.catch(() => {});

  return next;
}

export async function setPriority({ id, priority }) {
  if (priority !== null && !isPriority(priority)) throw new Error("That is not a priority.");
  await updateSettings({ priorities: { [id]: priority } });
}

export async function setDeadline({ id, day }) {
  if (day && !DAY.test(day)) throw new Error("That is not a date.");

  const task = (await readCache()).tasks[id];

  if (!task) throw new Error("This task is not known yet. Reload Calendar and try again.");

  const [year, month, date] = (day || "").split("-").map(Number);
  // An empty object clears it.
  const deadline = day ? { date: { year, month, day: date } } : {};

  await patchTask(task.list, id, { deadline }, await getAccessToken()).catch((error) => {
    throw new Error(`${error.message} A repeating task cannot have a deadline.`);
  });
  await refreshViews();
}

export async function createTask({ title, notes, list, day, priority }) {
  if (!title?.trim()) throw new Error("A task needs a title.");

  const body = { title: title.trim().slice(0, 1024), notes: (notes ?? "").slice(0, 8192), ...(DAY.test(day) && { due: dueOf(day) }) };
  const { id } = await insertTask(list, body, await getAccessToken());

  if (isPriority(priority)) await updateSettings({ priorities: { [id]: priority } });
  await refreshViews();
}
