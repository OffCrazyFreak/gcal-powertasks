import { moveWindow, planMoves } from "../shared/move-plan.js";
import { shiftDay } from "../shared/dates.js";
import { readCache, readSettings } from "./store.js";
import { callTool } from "./tool-api.js";

async function listScheduled(window, isAll) {
  const tasks = [];
  let pageToken = "";

  do {
    const filter = { timeFilter: { property: "SCHEDULED_TIME", ...window } };
    const page = await callTool("list_tasks", { filter, ...(pageToken && { pageToken }) });

    tasks.push(...(page.tasks ?? []));
    pageToken = page.nextPageToken ?? "";
  } while (pageToken && isAll);

  return { tasks, hasMore: Boolean(pageToken) };
}

// What would move today, and what is too old to move.
export async function readMoves(today) {
  const [settings, { lists }, { taskLists = [] }] = await Promise.all([
    readSettings(), readCache(), callTool("list_task_lists"),
  ]);
  const plan = (tasks) => planMoves({ tasks, toolLists: taskLists, lists, settings });
  const [recent, older] = await Promise.all([
    listScheduled(moveWindow(today, settings.maxAge), true),
    listScheduled({ endDate: shiftDay(today, -settings.maxAge - 1) }, false),
  ]);

  return { moves: plan(recent.tasks), older: plan(older.tasks), hasMoreOlder: older.hasMore, maxAge: settings.maxAge };
}
