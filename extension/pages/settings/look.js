import { CHOICES } from "../../shared/settings.js";
import { segmented, switchControl } from "../../ui/controls.js";
import { settingRow } from "./setting-row.js";
import { stylePreview } from "./style-preview.js";

export function lookSection({ settings, lists }, actions) {
  const toggle = (field, title, hint) => settingRow(title, hint, switchControl({
    id: field, label: title, isOn: settings[field], onChange: (value) => actions.change({ [field]: value }),
  }));

  const choice = (field, title, hint) => settingRow(title, hint, segmented({
    id: field, label: title, options: CHOICES[field], value: settings[field], onChange: (value) => actions.change({ [field]: value }),
  }));

  return [
    toggle("enabled", "Task colours", "Turns all colouring on or off"),
    choice("style", "Task style", "How a coloured task is drawn"),
    stylePreview({ settings, lists }),
    toggle("fadeFinished", "Fade finished tasks", "Keeps done and open tasks easy to tell apart"),
    toggle("strikeFinished", "Strike through finished tasks", "A line through the name of a done task"),
    choice("scrollNames", "Scroll long names", "A name that does not fit slides to its end and starts again"),
    toggle("deadlineWarning", "Deadline warning", "Marks tasks whose deadline has passed"),
    choice("lateStyle", "Late mark", "How a task past its deadline is marked"),
    toggle("dueEdge", "Colour on due entries", "The list colour down the edge of Calendar’s “Due:” entry"),
    toggle("nameTooltip", "Full name on hover", "A tooltip for a name that does not fit"),
    toggle("showFirstDay", "Show the first planned day", "Adds “↩ Tue” to moved tasks"),
    toggle("singleTaskColours", "Colour single tasks", "Pick a colour from a task’s details"),
    toggle("showWarnings", "Warnings in Calendar", "A message when tasks cannot be coloured"),
  ];
}

export function hidingSection({ settings }, actions) {
  const toggle = (field, title, hint) => settingRow(title, hint, switchControl({
    id: field, label: title, isOn: settings[field], onChange: (value) => actions.change({ [field]: value }),
  }));

  return [
    toggle("hideDone", "Hide finished tasks", "Calendar has its own switch for this in the view menu"),
    toggle("hidePast", "Hide past events", "Events that are over disappear from Calendar"),
    settings.hidePast && toggle("keepTodayEvents", "Keep today’s events", "Only earlier days are hidden"),
    settings.hidePast && toggle("keepBirthdays", "Keep birthdays", "Past birthdays stay"),
    toggle("reveal", "Show everything for now", "Brings back all that is hidden, also with Alt+Shift+H"),
  ].filter(Boolean);
}
