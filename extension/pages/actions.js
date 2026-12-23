import { ask } from "../shared/messages.js";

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
    if (area === "local") draw();
  });

  return {
    run,
    change: (patch) => run("updateSettings", { patch }),
    changeList: (id, list) => run("updateSettings", { patch: { lists: { [id]: list } } }),
  };
}
