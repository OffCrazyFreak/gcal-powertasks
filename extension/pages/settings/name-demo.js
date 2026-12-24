import { element } from "../../ui/dom.js";
import { icon } from "./preview.js";

const NAME = "Send the signed contract to the landlord before the weekend";
const POINTER = "M3 1.5l9.5 6.2-4.3.7 2.5 4.6-2 1.1-2.5-4.6L3 12.7z";

function pointer() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");

  path.setAttribute("d", POINTER);
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("class", "pointer");
  svg.append(path);

  return svg;
}

// A looping picture of what pointing at a cut-off name does with the chosen settings.
export function nameDemo({ scrollNames, nameTooltip }) {
  const pointed = scrollNames === "hover" || nameTooltip;
  const chip = element("div", { class: "demo-chip" }, element("span", { class: "tick" }, icon()),
    element("span", { class: "demo-window" }, element("span", { class: "demo-run", text: NAME })));

  // The key swaps the whole picture on a change, so its parts start together again.
  return element("div", { class: `name-demo ${scrollNames}${pointed ? " pointed" : ""}`, "aria-hidden": "true", "data-focus": `demo-${scrollNames}-${nameTooltip}` },
    nameTooltip && element("span", { class: "demo-tip", text: NAME }), chip, pointed && pointer());
}
