import { element } from "../../ui/dom.js";

export function settingRow(title, hint, control, isError = false) {
  return element("div", { class: "row" },
    element("div", {}, element("b", { text: title }), hint && element("small", { class: isError ? "error" : "", text: hint })), control);
}
