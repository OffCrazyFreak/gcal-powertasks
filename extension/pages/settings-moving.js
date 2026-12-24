import { isMaxAge } from "../shared/settings.js";
import { switchControl } from "../ui/controls.js";
import { element } from "../ui/dom.js";
import { settingRow } from "./setting-row.js";

export function movingSection({ settings }, actions) {
  const age = element("input", {
    type: "number", class: "field", min: "1", max: "365", value: String(settings.maxAge), "data-focus": "maxAge", "aria-label": "Days",
    onchange: (event) => {
      const maxAge = Number(event.target.value);

      if (isMaxAge(maxAge)) actions.change({ maxAge });
      else event.target.value = String(settings.maxAge);
    },
  });

  const toggle = (field, title, hint) => settingRow(title, hint, switchControl({
    id: field, label: title, isOn: settings[field], onChange: (value) => actions.change({ [field]: value }),
  }));

  return [
    settingRow("Move unfinished tasks every day", "Once a day, while the browser is running. Repeating tasks stay.", switchControl({
      id: "autoMove", label: "Move unfinished tasks every day", isOn: settings.autoMove, onChange: (autoMove) => actions.change({ autoMove }),
    })),
    settingRow("Oldest task to move, in days", "Older ones stay where they are", age),
    toggle("moveDeadline", "Move the deadline too", "A moved task’s deadline shifts by the same number of days"),
    toggle("keepEventEnd", "Keep an event’s end", "Changing the start in Calendar’s event editor leaves the end where it is"),
  ];
}
