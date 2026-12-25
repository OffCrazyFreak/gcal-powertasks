import { updateSettings } from "./store.js";
import { callTool } from "./tool-api.js";

const GIVE_UP_CHECKING_AFTER = 7 * 24 * 60 * 60 * 1000;

// Offline, over the limit or a server fault: worth another try later, however often.
export const isOutage = (error) => error instanceof TypeError || error.status === 429 || error.status >= 500;

export async function readTask(id) {
  const answer = await callTool("get_task", { taskId: id });

  return answer.task ?? answer;
}

// The web link is what ties a task here to the one Calendar shows.
export async function linkOf({ id, link }) {
  return link ?? (await readTask(id).catch(() => null))?.link ?? "";
}

export async function setDay(id, day, deadline, isSeries) {
  const answer = await callTool("update_task", {
    taskId: id, scheduledDate: day, ...(deadline && { deadlineDate: deadline }), ...(isSeries && { updateSeries: true }),
  });

  return answer.task ?? answer;
}

// Moving must not carry on unattended once a time has been lost.
export async function checkTime(task, changed) {
  if (!task.time || changed.scheduledTime === task.time) return;

  await updateSettings({ autoMove: false });
  const lost = new Error(`Google changed the time of "${task.title}" (it was ${task.time.slice(0, 5)}), so daily moving is now off.`);

  throw Object.assign(lost, { isLostTime: true });
}

async function readPending() {
  const { pendingChecks = {} } = await chrome.storage.local.get("pendingChecks");

  return pendingChecks;
}

// Kept until the time is verified, because the worker can be stopped between the change and the check.
export async function expectTime({ id, title, time }) {
  if (!time) return;

  await chrome.storage.local.set({ pendingChecks: { ...(await readPending()), [id]: { title, time, at: Date.now() } } });
}

export async function forgetCheck(id) {
  const { [id]: done, ...rest } = await readPending();

  if (done) await chrome.storage.local.set({ pendingChecks: rest });
}

export async function checkInterrupted() {
  for (const [id, { title, time, at }] of Object.entries(await readPending())) {
    const current = await readTask(id).catch(() => null);

    // A task that cannot be read is tried again next time, for a week.
    if (!current && Date.now() - at < GIVE_UP_CHECKING_AFTER) continue;
    await forgetCheck(id);
    // Only a missing time counts, as a different one may be the user's own change.
    if (current && !current.scheduledTime && !current.deleted) await checkTime({ title, time }, current);
  }
}
