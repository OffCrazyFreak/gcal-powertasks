import { element } from "../ui/dom.js";

export function settingRow(title, hint, control) {
  return element("div", { class: "row" },
    element("div", {}, element("b", { text: title }), hint && element("small", { text: hint })), control);
}
