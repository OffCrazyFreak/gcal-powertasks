import { EDITOR_FIELDS } from "../shared/calendar-format.js";
import { isAfter } from "../shared/event-times.js";

const SETTLE = 500;

function read() {
  const fields = Object.fromEntries(Object.entries(EDITOR_FIELDS).map(([name, selector]) => [name, document.querySelector(selector)]));

  if (!fields.startDate || !fields.endDate) return null;

  const values = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field?.value ?? ""]));

  return { fields, values, days: { start: fields.startDate.dataset.date, end: fields.endDate.dataset.date } };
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

// Calendar drags the end along when the start changes; this puts it back where it was.
export function keepEventEnd({ isWanted }) {
  let before = null;
  let timer = 0;
  let isBusy = false;

  async function restore(kept, now) {
    const changed = ["endDate", "endTime"].filter((name) => now.fields[name] && kept.values[name] !== now.values[name]);
    const end = { day: kept.days.end, time: kept.values.endTime };

    // An end before the new start makes no sense, so Calendar's choice stays.
    if (!changed.length || !isAfter(end, { day: now.days.start, time: now.values.startTime })) return;
    for (const name of changed) await type(read().fields[name], kept.values[name]);
  }

  async function check() {
    const now = read();

    if (!now) before = null;
    if (!now || isBusy) return;

    const hasStartMoved = before && ["startDate", "startTime"].some((name) => before.values[name] !== now.values[name]);
    // Someone editing the end means to change it.
    const isAtEnd = [now.fields.endDate, now.fields.endTime].includes(document.activeElement);

    if (hasStartMoved && !isAtEnd) {
      isBusy = true;
      await restore(before, now);
      isBusy = false;
    }
    before = read();
  }

  function later() {
    if (!isWanted() || isBusy) return;
    before ??= read();
    clearTimeout(timer);
    timer = setTimeout(check, SETTLE);
  }

  const events = ["focusin", "pointerdown", "change", "click", "keyup", "focusout"];

  events.forEach((name) => document.addEventListener(name, later, true));
}
