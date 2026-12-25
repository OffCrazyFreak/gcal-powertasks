const MENU = "add-task";

// Everything the form needs arrives with the click, so no access to the page is asked for.
export function draftFrom({ selectionText, linkUrl, pageUrl }) {
  const selection = selectionText?.trim() ?? "";
  const source = linkUrl || pageUrl || "";
  const title = selection.split("\n")[0].slice(0, 200);

  return { title, notes: selection.length > title.length ? selection : "", link: /^https?:/.test(source) ? source : "" };
}

export function setUpQuickAdd() {
  if (!chrome.contextMenus) return;

  chrome.runtime.onInstalled.addListener(() => chrome.contextMenus.create({
    id: MENU, title: "Add to Google Tasks", contexts: ["page", "selection", "link"],
  }, () => chrome.runtime.lastError));
  chrome.contextMenus.onClicked.addListener(async (info) => {
    if (info.menuItemId !== MENU) return;
    // A key of its own, so a second right-click cannot fill this window.
    const key = `draft-${crypto.randomUUID()}`;

    await chrome.storage.session.set({ [key]: draftFrom(info) });
    await chrome.windows.create({ url: chrome.runtime.getURL(`pages/add.html?draft=${key}`), type: "popup", width: 400, height: 600 });
  });
}
