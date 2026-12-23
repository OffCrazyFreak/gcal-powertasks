import { isColour } from "../shared/colours.js";
import { importSettings } from "../shared/settings-file.js";
import { connect } from "./auth.js";
import { describeClient, saveClient } from "./client.js";
import { sendPageData, showWarningBadge } from "./calendar-tabs.js";
import { readCache, readOverview, readPageData, readSettings, replaceSettings, updateSettings } from "./store.js";
import { syncTasks } from "./sync.js";
import { matchByTitle } from "./title-match.js";
import { moveIfDue, moveNow, readMoveState, undoMove } from "./mover.js";

// The refresh token must never be readable from a page script.
// Firefox has no access levels; only this extension's own scripts can reach its storage there.
chrome.storage.local.setAccessLevel?.({ accessLevel: "TRUSTED_CONTEXTS" });

async function connectGoogle() {
  await connect();
  await syncTasks({ isFull: true });
}

async function matchChips({ chips, language }) {
  const { tasks } = await readCache();

  return matchByTitle(chips, tasks, language);
}

async function setTaskColour({ taskId, colour }) {
  if (colour !== null && !isColour(colour)) throw new Error("That is not a colour.");

  await updateSettings({ taskColours: { [taskId]: colour } });
}

const calendarHandlers = {
  readPageData,
  refresh: () => syncTasks(),
  matchChips,
  setTaskColour,
  reportWarning: ({ hasWarning }, sender) => showWarningBadge(sender.tab.id, hasWarning),
};

const pageHandlers = {
  readOverview,
  describeClient,
  saveClient: (message) => saveClient(message),
  readMoveState,
  moveNow,
  undoMove,
  connect: connectGoogle,
  refreshAll: () => syncTasks({ isFull: true }),
  updateSettings: ({ patch }) => updateSettings(patch),
  importSettings: async ({ text }) => {
    const { lists } = await readCache();

    await replaceSettings(importSettings(text), lists);
  },
};

function handlerFor(type, sender) {
  if (sender.id !== chrome.runtime.id) return undefined;

  const isOwnPage = sender.url?.startsWith(chrome.runtime.getURL(""));
  const handlers = isOwnPage ? pageHandlers : calendarHandlers;

  return Object.hasOwn(handlers, type) ? handlers[type] : undefined;
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const handler = handlerFor(message.type, sender);

  if (!handler) return false;

  Promise.resolve(handler(message, sender)).then(
    (data) => reply({ data }),
    (error) => reply({ error: error.message }),
  );

  return true;
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes.settings || changes.tasks)) sendPageData();
});

chrome.commands.onCommand.addListener(async (command) => {
  // The mover keeps its error for the toolbar menu to show.
  if (command === "move-now") return void moveNow().catch(() => {});
  if (command !== "toggle-colours") return;

  const { enabled } = await readSettings();

  await updateSettings({ enabled: !enabled });
});

const DAILY = "daily-move";
const tryDailyMove = () => moveIfDue().catch(() => {});

// Checked often, so a browser opened in the afternoon still moves that day.
async function scheduleDailyMove() {
  if (!(await chrome.alarms.get(DAILY))) await chrome.alarms.create(DAILY, { delayInMinutes: 1, periodInMinutes: 30 });
}

chrome.alarms.onAlarm.addListener(({ name }) => name === DAILY && tryDailyMove());
chrome.runtime.onStartup.addListener(tryDailyMove);
// A new version may keep more about each task than the old one stored.
chrome.runtime.onInstalled.addListener(({ reason }) => reason === "update" && syncTasks({ isFull: true }).catch(() => {}));
scheduleDailyMove();
