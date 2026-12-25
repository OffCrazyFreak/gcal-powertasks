import { CHOICES, isNumberFor, NUMBERS } from "../../shared/settings.js";
import { segmented } from "../../ui/controls.js";
import { element } from "../../ui/dom.js";
import { chip, sampleColours } from "./preview.js";
import { settingRow, subRows, toggleRow } from "./setting-row.js";

const RESTART_WARNING = "Restart repeating tasks? Google deletes their earlier copies for good, ticked ones too. Undo cannot bring them back.";

const REPEATING = {
  missed: "Only the overdue copy moves; the repeat keeps its days",
  series: "The repeat starts again today. Google deletes its earlier copies for good, ticked ones too",
  off: "Repeating tasks stay where they are",
};

const clock = (hour) => (hour ? `${String(hour).padStart(2, "0")}:00` : "When the browser starts");

export function movingSection(overview, actions) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);
  const { settings } = overview;
  const [first, last] = NUMBERS.moveHour;
  const hour = element("select", { class: "field", "data-focus": "moveHour", "aria-label": "Not before", onchange: (event) => actions.change({ moveHour: Number(event.target.value) }) },
    ...Array.from({ length: last - first + 1 }, (_, value) => element("option", { value: String(value), selected: value === settings.moveHour, text: clock(value) })));
  const age = element("input", {
    type: "number", class: "field", min: NUMBERS.maxAge[0], max: NUMBERS.maxAge[1], value: String(settings.maxAge),
    "data-focus": "maxAge", "aria-label": "Days",
    onchange: (event) => {
      const value = Number(event.target.value);

      if (isNumberFor("maxAge", value)) actions.change({ maxAge: value });
      else event.target.value = String(settings.maxAge);
    },
  });

  return [
    toggle("autoMove", "Move unfinished tasks every day", "Switch it on in one browser only."),
    subRows(settings.autoMove,
      settingRow("Not before", "The earliest time of day to move", hour),
      toggle("skipWeekends", "Skip weekends", "The daily move waits for Monday")),
    settingRow("Leave tasks older than", "In days. Also counts for “Move to today”.", age),
    settingRow("Repeating tasks", REPEATING[settings.repeating], segmented({
      id: "repeating", label: "Repeating tasks", options: CHOICES.repeating, value: settings.repeating,
      labels: { missed: "Move the copy", series: "Restart repeat", off: "Leave" },
      // The one choice that loses tasks for good is asked about first.
      onChange: (repeating) => (repeating !== "series" || settings.repeating === "series" || confirm(RESTART_WARNING)) && actions.change({ repeating }),
    })),
    toggle("moveDeadline", "Move deadlines too", "A moved task’s deadline shifts by the same number of days"),
    toggle("moveButton", "Move button in Calendar", "“Move to today” in the top bar while something is late"),
  ];
}

export function movingPreview(overview) {
  const { autoMove, moveDeadline, maxAge, moveHour, skipWeekends, repeating } = overview.settings;
  const when = autoMove
    ? `Today, moved ${moveHour ? `from ${clock(moveHour)}` : "when the browser starts"}${skipWeekends ? ", not on weekends" : ""}`
    : "Today, after “Move to today”";
  const [blue, green] = sampleColours(overview);
  const task = (title, colour, isGone, note) => chip({ key: `move_${title}`, title, colour, isGone, note });
  const weekly = task("Weekly review", green, false, { missed: "", series: "Now weekly from today", off: "" }[repeating]);
  const day = (label, ...chips) => element("div", { class: "day", "aria-hidden": "true" }, element("p", { class: "dim", text: label }), ...chips);

  return element("div", { class: "days stacked" },
    day("Earlier", task(`Older than ${maxAge} days, stays`, green, false), repeating === "off" && weekly),
    day(when, task("Call the bank", blue, false, moveDeadline ? "Due Mon" : "Due Fri"), task("Already planned", green, false),
      repeating !== "off" && weekly));
}
