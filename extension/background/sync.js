import { forgetIfRevoked, getAccessToken } from "./auth.js";
import { carryMarks } from "./carry-marks.js";
import { mergeReads } from "./merge-tasks.js";
import { readCache, rememberLists } from "./store.js";
import { listAll } from "./tasks-api.js";

const DAY = 24 * 60 * 60 * 1000;
// Raised when more is kept about each task, so older copies are read in full again.
const FORMAT = 3;
const SHORTEST_GAP = 10 * 1000;
// Lists are read side by side, so each read reaches back a little past the newest change seen.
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
  // Google's own timestamps are used, because a fast computer clock would skip edits.
  const updatedMin = new Date(Math.max((sync.changedAt ?? 0) - OVERLAP, 0)).toISOString();

  const reads = await Promise.all(
    current.map(({ id }) => readList(id, token, isFull || !known.has(id) ? undefined : updatedMin)),
  );
  const fullAt = isFull ? startedAt : sync.fullAt;
  const stamps = reads.flatMap(({ items }) => items.map(({ updated }) => Date.parse(updated) || 0));
  const changedAt = stamps.reduce((newest, stamp) => Math.max(newest, stamp), sync.changedAt ?? 0);

  await rememberLists(current);
  await chrome.storage.local.set({
    lists: current,
    tasks: mergeReads(tasks, reads),
    sync: { triedAt: startedAt, readAt: startedAt, changedAt, fullAt, format: FORMAT, error: "" },
  });
  await carryMarks();
}

async function runSync(wantsFull, isForced) {
  const cache = await readCache();
  const { triedAt = 0, fullAt = 0 } = cache.sync;
  const wait = triedAt + SHORTEST_GAP - Date.now();

  if (!wantsFull && !isForced && wait > 0) return wait;

  try {
    await readTasks(cache, wantsFull || cache.sync.format !== FORMAT || Date.now() - fullAt > DAY);
  } catch (error) {
    await chrome.storage.local.set({ sync: { ...cache.sync, triedAt: Date.now(), error: error.message } });
    throw error;
  } finally {
    await forgetIfRevoked();
  }

  return 0;
}

// Resolves to how many milliseconds to wait when the last read was too recent.
export async function syncTasks({ isFull = false, isForced = false } = {}) {
  // A read already under way started before this request, so it cannot answer it.
  const previous = running;
  const current = Promise.resolve(previous).catch(() => {}).then(() => runSync(isFull, isForced));

  running = current;

  try {
    return await current;
  } finally {
    if (running === current) running = null;
  }
}
