// Asks a Calendar tab what it sees; null when no tab answers.
export async function readCalendarStatus(query) {
  const tabs = await chrome.tabs.query({ url: "https://calendar.google.com/*", ...query });

  for (const { id } of tabs) {
    try {
      return await chrome.tabs.sendMessage(id, { type: "readStatus" });
    } catch {
      // Opened before the extension was loaded; try the next tab.
    }
  }

  return null;
}
