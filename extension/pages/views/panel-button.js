import { element } from "../../ui/dom.js";

const sidebar = globalThis.browser?.sidebarAction;
let windowId;

// Read early, because opening the panel is only allowed straight from the click.
chrome.windows?.getCurrent().then((window) => { windowId = window.id; });

export function panelButton() {
  if (!chrome.sidePanel?.open && !sidebar) return null;

  return element("button", {
    type: "button", class: "text", "data-focus": "panel", text: "Side panel",
    onclick: async () => {
      if (sidebar) await sidebar.open();
      else await chrome.sidePanel.open({ windowId });
      window.close();
    },
  });
}
