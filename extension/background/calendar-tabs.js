import { readPageData } from "./store.js";

export async function sendPageData() {
  const tabs = await chrome.tabs.query({ url: "https://calendar.google.com/*" });

  if (!tabs.length) return;

  const data = await readPageData();

  // A tab opened before the extension was loaded has nobody listening.
  await Promise.allSettled(tabs.map(({ id }) => chrome.tabs.sendMessage(id, { type: "pageData", data })));
}

export async function showWarningBadge(tabId, hasWarning) {
  await chrome.action.setBadgeBackgroundColor({ tabId, color: "#f29900" });
  await chrome.action.setBadgeText({ tabId, text: hasWarning ? "!" : "" });
}
