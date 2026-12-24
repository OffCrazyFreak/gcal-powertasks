import { segmented, switchControl } from "../../ui/controls.js";
import { element } from "../../ui/dom.js";

export function settingRow(title, hint, control, isError = false) {
  return element("div", { class: "row" },
    element("div", {}, element("b", { text: title }), hint && element("small", { class: isError ? "error" : "", text: hint })), control);
}

export function toggleRow({ settings }, actions, field, title, hint) {
  return settingRow(title, hint, switchControl({
    id: field, label: title, isOn: settings[field], onChange: (value) => actions.change({ [field]: value }),
  }));
}

export function choiceRow({ settings }, actions, field, title, hint, options, labels) {
  return settingRow(title, hint, segmented({
    id: field, label: title, options, labels, value: settings[field], onChange: (value) => actions.change({ [field]: value }),
  }));
}

// Options that only matter while their parent is on. They stay in the page, so they can slide.
export function subRows(isOpen, ...rows) {
  return element("div", { class: isOpen ? "sub open" : "sub", inert: !isOpen }, element("div", {}, ...rows));
}
