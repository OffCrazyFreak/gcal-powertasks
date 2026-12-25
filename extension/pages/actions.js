import { ask } from "../shared/messages.js";

const SHOWN_KEYS = ["settings", "lists", "tasks", "sync", "refreshToken", "driveSync", "seenTerms"];

// Runs a change and reports what went wrong in words, instead of failing silently.
export function createActions({ draw, showError }) {
  async function run(type, payload) {
    try {
      await ask(type, payload);
      showError("");
    } catch (error) {
      showError(error.message);
    }
    await draw();
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !SHOWN_KEYS.some((key) => key in changes)) return;
    // Redrawing would close a colour picker in use; closing it redraws.
    if (!document.querySelector(".powertasks-menu:not([hidden])")) draw();
  });

  return {
    draw,
    run,
    change: (patch) => run("updateSettings", { patch }),
    changeList: (id, list) => run("updateSettings", { patch: { lists: { [id]: list } } }),
  };
}
