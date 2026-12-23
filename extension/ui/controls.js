import { element } from "./dom.js";

export function switchControl({ id, label, isOn, onChange }) {
  return element("button", {
    type: "button",
    class: "switch",
    role: "switch",
    "data-focus": id,
    "aria-label": label,
    "aria-checked": String(isOn),
    onclick: () => onChange(!isOn),
  });
}

export function segmented({ id, label, options, value, onChange }) {
  const buttons = options.map((option) => element("button", {
    type: "button",
    "data-focus": `${id}-${option}`,
    "aria-pressed": String(option === value),
    text: option[0].toUpperCase() + option.slice(1),
    onclick: () => onChange(option),
  }));

  return element("div", { class: "segmented", role: "group", "aria-label": label }, ...buttons);
}

// Redrawing replaces the controls, so keyboard focus is put back on the same one.
export function redraw(container, ...children) {
  const focused = document.activeElement?.dataset?.focus;

  container.replaceChildren(...children.filter(Boolean));
  if (focused) container.querySelector(`[data-focus="${CSS.escape(focused)}"]`)?.focus();
}
