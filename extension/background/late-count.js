import { dayKey } from "../shared/dates.js";
import { countMovable } from "../shared/task-groups.js";
import { readMoveState } from "./move-state.js";
import { readCache, readSettings } from "./store.js";

// Every Calendar tab asks after every read, so a failed answer is not asked for again at once.
const RETRY_AFTER = 10 * 60 * 1000;

let asking = null;
let failedAt = 0;

async function readPreviewMoves() {
  if (Date.now() - failedAt < RETRY_AFTER) return [];
  asking ??= readMoveState().finally(() => { asking = null; });

  const { preview } = await asking;

  if (!preview) failedAt = Date.now();

  return preview?.moves ?? [];
}

// What Calendar's button offers is what the mover would take, asked only when something is late.
export async function readLate() {
  const [{ tasks }, settings] = await Promise.all([readCache(), readSettings()]);

  if (!countMovable(Object.values(tasks), settings, dayKey(new Date()))) return 0;

  const moves = await readPreviewMoves();

  // Restarting a repeat deletes its earlier copies, so that is left to the menu, which lists them first.
  return moves.some(({ isSeries }) => isSeries) ? 0 : moves.length;
}
