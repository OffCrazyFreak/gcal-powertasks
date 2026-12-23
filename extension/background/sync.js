import { getAccessToken } from "./auth.js";
import { mergeReads } from "./merge-tasks.js";
import { readCache, rememberLists } from "./store.js";
import { listAll } from "./tasks-api.js";

const DAY = 24 * 60 * 60 * 1000;
const SHORTEST_GAP = 10 * 1000;
// Google stamps changes with its own clock, so each read reaches back past the last one.
const OVERLAP = 2 * 60 * 1000;

let running = null;

async function readList(list, token, updatedMin) {
  const params = { showCompleted: "true", showHidden: "true", showAssigned: "true" };
  const changes = updatedMin && { updatedMin, showDeleted: "true" };
  const items = await listAll(`/lists/${encodeURIComponent(list)}/tasks`, token, { ...params, ...changes });

  return { list, items, isFull: !updatedMin };
}

async function readTasks({ lists, tasks, sync }, isFull) {
  const startedAt = Date.now();
  const token = await getAccessToken();
  const current = (await listAll("/users/@me/lists", token)).map(({ id, title }) => ({ id, title }));
  const known = new Set(lists.map(({ id }) => id));
  const updatedMin = new Date((sync.readAt ?? 0) - OVERLAP).toISOString();

  const reads = await Promise.all(
    current.map(({ id }) => readList(id, token, isFull || !known.has(id) ? undefined : updatedMin)),
  );
  const fullAt = isFull ? startedAt : sync.fullAt;

  await rememberLists(current);
  await chrome.storage.local.set({
    lists: current,
    tasks: mergeReads(tasks, reads),
    sync: { triedAt: startedAt, readAt: startedAt, fullAt, error: "" },
  });
}

async function runSync(wantsFull) {
  const cache = await readCache();
  const { triedAt = 0, fullAt = 0 } = cache.sync;
  const wait = triedAt + SHORTEST_GAP - Date.now();

  if (!wantsFull && wait > 0) return wait;

  try {
    await readTasks(cache, wantsFull || Date.now() - fullAt > DAY);
  } catch (error) {
    await chrome.storage.local.set({ sync: { ...cache.sync, triedAt: Date.now(), error: error.message } });
    throw error;
  }

  return 0;
}

// Resolves to how many milliseconds to wait when the last read was too recent.
export async function syncTasks({ isFull = false } = {}) {
  if (running && !isFull) return running;

  const previous = running;
  const current = Promise.resolve(previous).catch(() => {}).then(() => runSync(isFull));

  running = current;

  try {
    return await current;
  } finally {
    if (running === current) running = null;
  }
}
