import { STYLES } from "../shared/settings.js";
import { segmented, switchControl } from "../ui/controls.js";
import { settingRow } from "./setting-row.js";
import { stylePreview } from "./style-preview.js";

export function lookSection({ settings, lists }, actions) {
  const toggle = (field, title, hint) => settingRow(title, hint, switchControl({
    id: field, label: title, isOn: settings[field], onChange: (value) => actions.change({ [field]: value }),
  }));

  return [
    toggle("enabled", "Task colours", "Turns all colouring on or off"),
    settingRow("Task style", "How a coloured task is drawn", segmented({
      id: "style", label: "Task style", options: STYLES, value: settings.style, onChange: (style) => actions.change({ style }),
    })),
    stylePreview({ settings, lists }),
    toggle("fadeFinished", "Fade finished tasks", "Keeps done and open tasks easy to tell apart"),
    toggle("hideDone", "Hide finished tasks", "Calendar has its own switch for this in the view menu"),
    toggle("hidePast", "Hide past events", "Events that are over disappear from Calendar"),
    toggle("deadlineWarning", "Deadline warning", "Marks tasks whose deadline has passed"),
    toggle("showFirstDay", "Show the first planned day", "Adds “since Tue” to moved tasks"),
    toggle("singleTaskColours", "Colour single tasks", "Pick a colour from a task’s details"),
  ];
}
