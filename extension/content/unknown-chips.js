import { ask } from "../shared/messages.js";
import { chipText } from "./page-chips.js";

const BLOCK = "block";

// New chips get one fresh read of Google Tasks, then a match by title, before they count as lost.
export function createUnknownChips({ onSettled }) {
  const seen = new Set();
  const settled = new Set();
  const byTitle = new Map();
  let waiting = [];
  let isBusy = false;

  async function settle() {
    if (isBusy || !waiting.length) return;
    isBusy = true;

    const batch = waiting;
    waiting = [];

    try {
      const wait = await ask("refresh");

      if (wait > 0) {
        waiting.push(...batch);
        setTimeout(settle, wait);
        return;
      }

      const chips = batch.map((chip) => ({ key: chip.key, text: chipText(chip) }));
      const found = await ask("matchChips", { chips, language: document.documentElement.lang });

      for (const [key, taskId] of Object.entries(found)) byTitle.set(key, taskId);
      for (const { key } of batch) settled.add(key);
      onSettled();
      isBusy = false;
      // Chips that showed up during the read are still waiting.
      settle();
    } catch {
      // Offline or signed out: the popup shows why, and a later look retries these.
      for (const { key } of batch) seen.delete(key);
    } finally {
      isBusy = false;
    }
  }

  return {
    byTitle,
    add(unmatched) {
      const fresh = unmatched.filter(({ key }) => !seen.has(key));

      for (const { key } of fresh) seen.add(key);
      waiting.push(...fresh);
      settle();
    },
    // Timed blocks share their prefix with other things, so they never count as lost.
    lostAmong: (unmatched) => unmatched.filter(({ key, kind }) => kind !== BLOCK && settled.has(key)),
  };
}
