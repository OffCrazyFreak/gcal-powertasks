import { readSettings } from "./store.js";

const MENU = "add-task";

// Everything the form needs arrives with the click, so no access to the page is asked for.
export function draftFrom({ selectionText, linkUrl, pageUrl }) {
  const selection = selectionText?.trim() ?? "";
  const source = linkUrl || pageUrl || "";
  const title = selection.split("\n")[0].slice(0, 200);

  return { title, notes: selection.length > title.length ? selection : "", link: /^https?:/.test(source) ? source : "" };
}

// The entry is hidden rather than removed, so switching it back needs no reinstall.
async function showAsChosen() {
  const { quickAdd } = await readSettings();

  chrome.contextMenus.update(MENU, { visible: quickAdd }, () => chrome.runtime.lastError);
}

export function setUpQuickAdd() {
  if (!chrome.contextMenus) return;

  chrome.runtime.onInstalled.addListener(() => chrome.contextMenus.create({
    id: MENU, title: "Add to Google Tasks", contexts: ["page", "selection", "link"],
  }, () => {
    void chrome.runtime.lastError;
    showAsChosen();
  }));
  chrome.storage.onChanged.addListener((changes, area) => area === "local" && changes.settings && showAsChosen());
  // Again on every start, in case a browser forgets that the entry was hidden.
  showAsChosen();
  chrome.contextMenus.onClicked.addListener(async (info) => {
    if (info.menuItemId !== MENU) return;
    // A key of its own, so a second right-click cannot fill this window.
    const key = `draft-${crypto.randomUUID()}`;

    await chrome.storage.session.set({ [key]: draftFrom(info) });
    await chrome.windows.create({ url: chrome.runtime.getURL(`pages/add.html?draft=${key}`), type: "popup", width: 400, height: 600 });
  });
}
