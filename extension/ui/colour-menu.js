import { PALETTE } from "../shared/colours.js";
import { element } from "./dom.js";

export const COLOUR_MENU_CSS = `
.powertasks-menu{display:grid;grid-template-columns:repeat(8,24px);gap:6px;padding:8px 0;width:max-content}
.powertasks-menu[hidden]{display:none}
.powertasks-menu .swatch{width:24px;height:24px;border:0;border-radius:50%;padding:0;cursor:pointer}
.powertasks-menu .swatch:hover{box-shadow:0 0 0 3px color-mix(in srgb,currentColor 25%,transparent)}
.powertasks-menu .swatch:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.powertasks-menu .swatch[aria-pressed="true"]{outline:2px solid currentColor;outline-offset:2px}
.powertasks-menu label{grid-column:1/-1;display:flex;align-items:center;gap:8px;margin-top:4px}
.powertasks-menu input{width:40px;height:24px;border:0;padding:0;background:none;cursor:pointer}
.powertasks-menu .reset{grid-column:1/-1;justify-self:start;border:0;background:none;font:inherit;color:var(--acc,inherit);cursor:pointer;border-radius:16px;padding:6px 12px}
.powertasks-menu .reset:hover{background:color-mix(in srgb,currentColor 10%,transparent)}
`;

export function createColourMenu({ id, value, resetLabel, onPick }) {
  const swatches = PALETTE.map(({ name, colour }) => {
    const swatch = element("button", {
      type: "button",
      class: "swatch",
      title: name,
      "aria-label": name,
      "data-focus": `${id}-${colour}`,
      "aria-pressed": String(colour === value),
      onclick: () => onPick(colour),
    });

    swatch.style.background = colour;

    return swatch;
  });
  const custom = element("input", { type: "color", value: value ?? "#4285f4", onchange: (event) => onPick(event.target.value) });
  const reset = resetLabel && element("button", { type: "button", class: "reset", text: resetLabel, onclick: () => onPick(null) });

  return element("div", { class: "powertasks-menu" }, ...swatches, element("label", {}, custom, "Your own colour"), reset);
}
