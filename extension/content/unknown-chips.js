import { ask } from "../shared/messages.js";
import { chipText } from "./page-chips.js";

const BLOCK = "block";

function matchByTitle(chips) {
  return ask("matchChips", { chips, language: document.documentElement.lang });
}

// New chips get one fresh read of Google Tasks, then a match by title, before they count as lost.
export function createUnknownChips({ onSettled }) {
  const seen = new Set();
  const settled = new Map();
  const byTitle = new Map();
  let waiting = [];
  let isBusy = false;
  let timer = 0;

  // Only the asked chips change, so a match for other chips survives.
  function apply(chips, found) {
    for (const { key } of chips) {
      if (found[key]) byTitle.set(key, found[key]);
      else byTitle.delete(key);
    }
  }

  async function match(batch) {
    const chips = batch.map((chip) => ({ key: chip.key, text: chipText(chip) }));
    const found = await matchByTitle(chips);

    apply(chips, found);
  }

  async function readAndMatch(batch) {
    // The saved tasks answer at once; the fresh read below corrects them.
    await match(batch);
    onSettled();

    const wait = await ask("refresh");

    if (wait > 0) return wait;

    await match(batch);
    for (const chip of batch) settled.set(chip.key, { key: chip.key, text: chipText(chip) });
    onSettled();

    return 0;
  }

  async function settle() {
    if (isBusy || timer || !waiting.length) return;
    isBusy = true;

    const batch = waiting;
    let wait = 0;
    waiting = [];

    try {
      wait = await readAndMatch(batch);
      if (wait > 0) waiting.unshift(...batch);
    } catch {
      // Offline or signed out: the popup shows why, and a later look retries these.
      for (const { key } of batch) seen.delete(key);
    }
    isBusy = false;

    if (wait <= 0) return settle();
    timer = setTimeout(() => {
      timer = 0;
      settle();
    }, wait);
  }

  return {
    byTitle,
    add(unmatched) {
      const fresh = unmatched.filter(({ key }) => !seen.has(key));

      for (const { key } of fresh) seen.add(key);
      waiting.push(...fresh);
      settle();
    },
    // Newly read tasks may match, or no longer match, a chip that only its title can identify.
    async rematch() {
      if (!settled.size) return;

      const chips = [...settled.values()];
      const found = await matchByTitle(chips).catch(() => null);

      if (!found) return;

      const isSame = chips.every(({ key }) => JSON.stringify(byTitle.get(key)) === JSON.stringify(found[key]));

      if (isSame) return;
      apply(chips, found);
      onSettled();
    },
    // Timed blocks share their prefix with other things, so they never count as lost.
    lostAmong: (unmatched) => unmatched.filter(({ key, kind }) => kind !== BLOCK && settled.has(key)),
  };
}
