import { CHOICES } from "../../shared/settings.js";
import { element } from "../../ui/dom.js";
import { choiceRow, subRows, toggleRow } from "./setting-row.js";
import { icon, preview } from "./preview.js";

export function deadlinesSection(overview, actions) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);

  return [
    !overview.settings.enabled && element("p", { class: "note warning", text: "Task styling is off under Task look, so Calendar shows no marks for now." }),
    toggle("deadlineWarning", "Flag missed deadlines", "Marks unfinished tasks whose deadline has passed"),
    subRows(overview.settings.deadlineWarning,
      choiceRow(overview, actions, "lateStyle", "Flag style", "What the mark looks like", CHOICES.lateStyle,
        { tag: "Badge", text: "Text", outline: "Border" })),
    toggle("dueEdge", "List colour on “Due:” entries", "A stripe on the left of Calendar’s red deadline entry"),
  ];
}

// Calendar's own deadline entry is red, with a target and no tick.
function dueEntry() {
  const fill = element("div", { class: "sample due", role: "button" }, element("span", { class: "tick" }, icon({ isTarget: true })),
    element("span", { class: "name" }, element("span", { text: "Due: Project report" })));

  return element("div", { class: "slot" }, element("div", { "data-eventchip": "", "data-eventid": "tasks_/dl_sample" }, fill));
}

export function deadlinesPreview(overview) {
  return preview(overview, [
    { key: "tasks_late", title: "Three days past", task: { deadline: "2026-06-07" } },
    { key: "tasks_/dl_sample", title: "", task: { deadline: "2026-06-07" }, isGone: true },
    { key: "tasks_ontime", title: "Still in time", task: { deadline: "2026-06-20" } },
  ], { scope: "#deadlines", extra: [dueEntry()] });
}
