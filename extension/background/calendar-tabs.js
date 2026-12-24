import { readPageData } from "./store.js";

export async function sendPageData() {
  const tabs = await chrome.tabs.query({ url: "https://calendar.google.com/*" });

  if (!tabs.length) return;

  const data = await readPageData();

  // A tab opened before the extension was loaded has nobody listening.
  await Promise.allSettled(tabs.map(({ id }) => chrome.tabs.sendMessage(id, { type: "pageData", data })));
}

const BADGE_COLOUR = "#f29900";

export async function showWarningBadge(tabId, hasWarning) {
  await chrome.action.setBadgeBackgroundColor({ tabId, color: BADGE_COLOUR });
  // Null lets the tab fall back to the badge of a failed move.
  await chrome.action.setBadgeText({ tabId, text: hasWarning ? "!" : null });
}

export async function showMoveBadge(hasFailed) {
  await chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOUR });
  await chrome.action.setBadgeText({ text: hasFailed ? "!" : "" });
}
