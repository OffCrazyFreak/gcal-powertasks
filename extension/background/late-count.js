import { dayKey } from "../shared/dates.js";
import { countMovable } from "../shared/task-groups.js";
import { readMoveState } from "./move-state.js";
import { readCache, readSettings } from "./store.js";

// What Calendar's button offers is what the mover would take, asked only when something is late.
export async function readLate() {
  const [{ tasks }, settings] = await Promise.all([readCache(), readSettings()]);

  // Restarting repeats deletes their earlier copies, so that is left to the menu, which lists them first.
  if (settings.repeating === "series" || !countMovable(Object.values(tasks), settings, dayKey(new Date()))) return 0;

  return (await readMoveState()).preview?.moves.length ?? 0;
}
