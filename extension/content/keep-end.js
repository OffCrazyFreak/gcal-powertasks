import { EDITOR_FIELDS } from "../shared/calendar-format.js";
import { judgeChange } from "../shared/event-times.js";

const SETTLE = 500;

const fieldOf = (name) => document.querySelector(EDITOR_FIELDS[name]);

function read() {
  const [startDate, startTime, endDate, endTime] = ["startDate", "startTime", "endDate", "endTime"].map(fieldOf);

  if (!startDate || !endDate) return null;

  return {
    // Which event is being edited, so one event's end is never written onto another.
    page: location.pathname,
    start: { day: startDate.dataset.date, time: startTime?.value ?? "" },
    end: { day: endDate.dataset.date, time: endTime?.value ?? "" },
    values: { endDate: endDate.value, endTime: endTime?.value ?? "" },
  };
}

const pause = () => new Promise((resolve) => setTimeout(resolve, SETTLE));

// Typed the way a person would, as the editor only takes a value it hears about.
async function type(field, value) {
  field.focus();
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
  field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
  field.blur();
  await pause();
}

async function restore(kept) {
  const focused = document.activeElement;

  for (const name of ["endDate", "endTime"]) {
    const field = fieldOf(name);

    // Saving or closing the editor midway removes the fields.
    if (!field || read()?.page !== kept.page) return;
    if (field.value !== kept.values[name]) await type(field, kept.values[name]);
  }
  focused?.focus?.();
}

// Calendar drags the end along when the start changes; this puts it back where it was.
export function keepEventEnd({ isWanted }) {
  let before = null;
  let timer = 0;
  let isBusy = false;

  async function check() {
    const now = read();
    const verdict = before && now?.page === before.page ? judgeChange(before, now) : "take";

    // Half-typed starts have not moved the end yet, so the last settled times stay.
    if (verdict === "wait") return;
    if (verdict === "restore") {
      isBusy = true;
      try {
        await restore(before);
      } finally {
        isBusy = false;
      }
    }
    before = read();
  }

  function later() {
    if (!isWanted() || isBusy) return;
    if (before?.page !== location.pathname) before = read();
    clearTimeout(timer);
    timer = setTimeout(check, SETTLE);
  }

  const events = ["focusin", "pointerdown", "change", "click", "keyup", "focusout"];

  events.forEach((name) => document.addEventListener(name, later, true));
}
