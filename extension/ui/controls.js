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
  const { dataset, selectionStart, selectionEnd } = document.activeElement ?? {};

  container.replaceChildren(...children.filter(Boolean));
  if (!dataset?.focus) return;

  const next = container.querySelector(`[data-focus="${CSS.escape(dataset.focus)}"]`);

  next?.focus();
  // A rebuilt text field puts the cursor at the start, so typing would go in front.
  if (next && selectionStart != null) next.setSelectionRange(selectionStart, selectionEnd);
}
