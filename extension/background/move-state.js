import { dayKey } from "../shared/dates.js";
import { readMoves } from "./move-read.js";
import { readCache, readSettings } from "./store.js";

const PREVIEW_AGE = 10 * 60 * 1000;

export const forgetPreview = () => chrome.storage.session.remove("preview");

// Google limits how often the whole app may ask, so opening the popup again reuses the answer.
async function readPreview(today) {
  const [{ preview }, { sync }, settings] = await Promise.all([
    chrome.storage.session.get("preview"), readCache(), readSettings(),
  ]);
  const key = JSON.stringify([today, sync.changedAt, settings.maxAge, settings.lists, settings.repeating]);

  if (preview?.key === key && Date.now() - preview.at < PREVIEW_AGE) return preview.value;

  const value = await readMoves(today);

  await chrome.storage.session.set({ preview: { key, at: Date.now(), value } });

  return value;
}

export async function readMoveState() {
  const { lastMove = null, moveError = "" } = await chrome.storage.local.get(["lastMove", "moveError"]);
  const today = dayKey(new Date());
  const state = { lastMove: lastMove?.today === today ? lastMove : null, moveError };

  // Offline or over the limit, the last move and Undo still show.
  try {
    return { ...state, preview: await readPreview(today) };
  } catch (error) {
    return { ...state, moveError: moveError || error.message, preview: null };
  }
}

export const dismissMoveError = () => chrome.storage.local.set({ moveError: "" });
