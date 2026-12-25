import { CHOICES } from "../../shared/settings.js";
import { element } from "../../ui/dom.js";
import { choiceRow, subRows, toggleRow } from "./setting-row.js";
import { nameDemo } from "./name-demo.js";
import { preview } from "./preview.js";

const TODAY = "2026-06-10";

export function lookSection(overview, actions) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);
  const { settings } = overview;

  return [
    toggle("enabled", "Style tasks in Calendar", "Colours, marks and hidden lists. Off leaves Calendar’s own look."),
    subRows(settings.enabled,
      choiceRow(overview, actions, "style", "Task style", "How an open task is filled", CHOICES.style),
      toggle("fadeFinished", "Fade finished tasks", "Done tasks step back behind open ones"),
      toggle("strikeFinished", "Cross out finished names", "A line through the name of a done task"),
      toggle("showFirstDay", "Show where a task started", "A moved task gets ↩ and the day, such as ↩ Tue"),
      subRows(settings.showFirstDay,
        toggle("tagBesidePriority", "Also beside priority bars", "Leaves little room for the name")),
      choiceRow(overview, actions, "priorityMark", "Priority mark", "How a task’s priority shows in Calendar", CHOICES.priorityMark,
        { bars: "Bars", edge: "Edge", off: "Off" }),
      toggle("taskFields", "Priority and deadline on a task", "Set them in the task’s details"),
      toggle("singleTaskColours", "Own colour for a single task", "Pick it in the task’s details"),
      choiceRow(overview, actions, "scrollNames", "Long names", "For names that do not fit", CHOICES.scrollNames,
        { off: "Cut off", hover: "Scroll on hover", always: "Always scroll" })),
    toggle("nameTooltip", "Full name on hover", "A small label with the whole name of a cut-off task"),
  ];
}

export function lookPreview(overview) {
  const { showFirstDay, singleTaskColours, enabled, scrollNames } = overview.settings;

  const scrolls = overview.settings.scrollNames === "hover" || overview.settings.nameTooltip;

  const tasks = preview(overview, [
    { key: "tasks_open", title: "Open task", task: {} },
    { key: "tasks_long", title: "Send the signed contract to the landlord before the weekend", task: {} },
    { key: "tasks_moved", title: "Moved task", task: { since: showFirstDay ? "2026-06-09" : "" } },
    { key: "tasks_urgent", title: "Urgent, moved task", task: { since: showFirstDay ? "2026-06-09" : "" }, priority: "urgent" },
    { key: "tasks_own", title: singleTaskColours ? "Task with its own colour" : "One more task", task: {}, own: singleTaskColours ? "#8e24aa" : "" },
    { key: "tasks_done", title: "Finished task", task: { done: true, due: TODAY } },
  ], { scope: "#look", dayLabel: scrolls ? "Point at the long name to try it" : "" });

  // Scrolling is part of the task styling, so it stands still while that is off.
  return element("div", { class: "stack" }, tasks, nameDemo({ ...overview.settings, scrollNames: enabled ? scrollNames : "off" }));
}
