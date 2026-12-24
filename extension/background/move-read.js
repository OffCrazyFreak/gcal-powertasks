import { moveWindow, planMoves } from "../shared/move-plan.js";
import { shiftDay } from "../shared/dates.js";
import { readCache, readSettings } from "./store.js";
import { callTool } from "./tool-api.js";

async function listPage(window, pageToken) {
  const filter = { timeFilter: { property: "SCHEDULED_TIME", ...window } };
  const page = await callTool("list_tasks", { filter, ...(pageToken && { pageToken }) });

  return { tasks: page.tasks ?? [], next: page.nextPageToken ?? "" };
}

async function listAllScheduled(window) {
  const tasks = [];
  let pageToken = "";

  do {
    const page = await listPage(window, pageToken);

    tasks.push(...page.tasks);
    pageToken = page.next;
  } while (pageToken);

  return tasks;
}

// Stops at the first page with something movable, as old tasks can run to thousands.
async function findOlder(window, plan) {
  let pageToken = "";

  do {
    const page = await listPage(window, pageToken);
    const older = plan(page.tasks);

    pageToken = page.next;
    if (older.length) return { older, hasMoreOlder: Boolean(pageToken) };
  } while (pageToken);

  return { older: [], hasMoreOlder: false };
}

async function listTaskLists() {
  const taskLists = [];
  let pageToken = "";

  do {
    const page = await callTool("list_task_lists", pageToken ? { pageToken } : undefined);

    taskLists.push(...(page.taskLists ?? []));
    pageToken = page.nextPageToken ?? "";
  } while (pageToken);

  return taskLists;
}

// What would move today, and what is too old to move.
export async function readMoves(today) {
  const [settings, { lists }, taskLists] = await Promise.all([
    readSettings(), readCache(), listTaskLists(),
  ]);
  const plan = (tasks) => planMoves({ tasks, toolLists: taskLists, lists, settings, today });
  const [recent, { older, hasMoreOlder }] = await Promise.all([
    listAllScheduled(moveWindow(today, settings.maxAge)),
    findOlder({ endDate: shiftDay(today, -settings.maxAge - 1) }, plan),
  ]);

  return { moves: plan(recent), older, hasMoreOlder, maxAge: settings.maxAge };
}
