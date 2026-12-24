import { isNumberFor, NUMBERS } from "../../shared/settings.js";
import { switchControl } from "../../ui/controls.js";
import { element } from "../../ui/dom.js";
import { settingRow } from "./setting-row.js";

export function movingSection({ settings }, actions) {
  const number = (field, label) => element("input", {
    type: "number", class: "field", min: NUMBERS[field][0], max: NUMBERS[field][1], value: String(settings[field]),
    "data-focus": field, "aria-label": label,
    onchange: (event) => {
      const value = Number(event.target.value);

      if (isNumberFor(field, value)) actions.change({ [field]: value });
      else event.target.value = String(settings[field]);
    },
  });

  const toggle = (field, title, hint) => settingRow(title, hint, switchControl({
    id: field, label: title, isOn: settings[field], onChange: (value) => actions.change({ [field]: value }),
  }));

  return [
    settingRow("Move unfinished tasks every day", "Once a day, while the browser is running. Switch it on in one browser only, or Undo may be moved again. Repeating tasks stay.", switchControl({
      id: "autoMove", label: "Move unfinished tasks every day", isOn: settings.autoMove, onChange: (autoMove) => actions.change({ autoMove }),
    })),
    settingRow("Oldest task to move, in days", "Older ones stay where they are", number("maxAge", "Days")),
    toggle("skipWeekends", "Skip weekends", "The daily move waits for Monday"),
    settingRow("Move from this hour", "0 moves as soon as the browser starts", number("moveHour", "Hour")),
    toggle("moveDeadline", "Move the deadline too", "A moved task’s deadline shifts by the same number of days"),
    toggle("keepEventEnd", "Keep an event’s end", "Changing the start in Calendar’s event editor leaves the end where it is"),
  ];
}
