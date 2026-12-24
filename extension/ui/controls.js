import { element } from "./dom.js";
import { morph } from "./morph.js";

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

export function segmented({ id, label, options, value, onChange, labels = {} }) {
  const buttons = options.map((option) => element("button", {
    type: "button",
    "data-focus": `${id}-${option}`,
    "aria-pressed": String(option === value),
    text: labels[option] ?? option[0].toUpperCase() + option.slice(1),
    onclick: () => onChange(option),
  }));

  return element("div", { class: "segmented", role: "group", "aria-label": label }, ...buttons);
}

// Nodes are kept where they can be, so focus stays and changes can animate.
export function redraw(container, ...children) {
  const { dataset } = document.activeElement ?? {};
  const built = container.cloneNode(false);

  built.append(...children.filter(Boolean));
  morph(container, built);
  // A row added above can still replace the focused control, so it is found again.
  const lost = dataset?.focus && document.activeElement?.dataset.focus !== dataset.focus;

  if (lost) container.querySelector(`[data-focus="${CSS.escape(dataset.focus)}"]`)?.focus();
}
