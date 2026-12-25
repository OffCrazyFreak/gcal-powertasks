import { element } from "../../ui/dom.js";
import { eyeIcon } from "../eye-icon.js";

function listRow(list, settings, actions) {
  const { colour, shown } = settings.lists[list.id] ?? { shown: true };
  const dot = element("i", { class: "dot" });
  const eye = element("button", {
    type: "button",
    class: "eye",
    "data-focus": `eye-${list.id}`,
    "aria-label": `Show ${list.title}`,
    "aria-pressed": String(shown),
    onclick: () => actions.changeList(list.id, { shown: !shown }),
  }, eyeIcon(shown));

  dot.style.background = colour ?? "";

  return element("li", { class: shown ? "" : "off" }, dot, element("b", { text: list.title }),
    element("span", { class: "dim", text: `${list.open} open` }), eye);
}

export const listsView = (lists, settings, actions) => element("ul", {}, ...lists.map((list) => listRow(list, settings, actions)));
