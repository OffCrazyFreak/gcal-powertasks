import { createColourMenu } from "../../ui/colour-menu.js";
import { element } from "../../ui/dom.js";
import { isColour } from "../../shared/colours.js";

function pickColour({ id, label, value, resetLabel, onPick, draw }) {
  const dialog = element("dialog", { class: "picker", "aria-label": label });
  const choose = (colour) => {
    dialog.close();
    dialog.remove();
    onPick(colour);
  };
  const menu = createColourMenu({ id, value, resetLabel, onPick: choose });
  // A native system colour dialog can close the toolbar popup before the selection returns.
  const input = element("input", { type: "text", value: value || "", placeholder: "#4285f4",
    maxlength: 7, "aria-label": "Hex colour", pattern: "#[0-9a-fA-F]{6}", required: true });
  const form = element("form", { onsubmit: (event) => {
    event.preventDefault();
    const colour = input.value.toLowerCase();
    if (isColour(colour)) choose(colour);
  } }, input, element("button", { class: "text", text: "Apply" }));

  menu.querySelector("label").replaceWith(form);
  dialog.append(element("header", {}, element("b", { text: label }),
    element("button", { class: "text", text: "Close", onclick: () => dialog.close() })), menu);
  dialog.onclose = () => {
    dialog.remove();
    draw();
  };
  dialog.onclick = (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
  document.body.append(dialog);
  dialog.showModal();
}

export function colourDot(options) {
  const dot = element("button", {
    type: "button", class: "dot", "data-focus": options.id, "aria-label": options.label,
    "aria-haspopup": "dialog", onclick: () => pickColour(options),
  });
  dot.style.background = options.value ?? "";
  return dot;
}
