import { buildCss } from "../../shared/chip-css.js";
import { dayKey, shiftDay } from "../../shared/dates.js";
import { element } from "../../ui/dom.js";
import { surfaceColour } from "../../ui/surface.js";

const FALLBACK = ["#4285f4", "#7cb342", "#f4511e"];

// One sample for each thing the settings above and below change.
function samples(today) {
  return [
    { title: "Open task" },
    { title: "Moved task", since: shiftDay(today, -2) },
    { title: "Past its deadline", deadline: shiftDay(today, -1) },
    { title: "Finished task", done: true },
  ];
}

function circle() {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");

  icon.setAttribute("viewBox", "0 0 16 16");
  icon.innerHTML = '<circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/>';

  return icon;
}

// Built the way Calendar builds a task, so the same rules paint it as on the real page.
function sample({ title }, key) {
  const tick = element("button", { type: "button", tabindex: "-1", "aria-hidden": "true" }, circle());
  const fill = element("div", { class: "sample", style: "background-color:#039be5" }, tick, element("span", { text: title }));

  return element("div", { "data-eventchip": "", "data-eventid": key }, fill);
}

export function stylePreview({ settings, lists }) {
  const today = dayKey(new Date());
  const listIds = FALLBACK.map((_, index) => lists[index]?.id ?? `sample-${index}`);
  const shown = Object.fromEntries(listIds.map((id, index) => [id, { colour: settings.lists[id]?.colour ?? FALLBACK[index], shown: true }]));
  const tasks = samples(today).map((task, index) => ({ ...task, id: `preview-${index}`, list: listIds[index % listIds.length] }));
  const matched = new Map(tasks.map((task) => [`tasks_preview${task.id.slice(-1)}`, task]));
  const since = settings.showFirstDay;

  if (!since) tasks.forEach((task) => delete task.since);

  const style = element("style", {
    text: buildCss({ matched, settings: { ...settings, lists: shown, taskColours: {}, enabled: true }, today, surface: surfaceColour() }),
  });
  const chips = [...matched].map(([key, task]) => sample(task, key));

  return element("div", { class: `preview ${settings.enabled ? "" : "off"}`, "aria-hidden": "true" }, ...chips, style);
}
