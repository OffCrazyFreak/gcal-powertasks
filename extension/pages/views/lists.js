import { element } from "../../ui/dom.js";
import { switchControl } from "../../ui/controls.js";
import { eyeIcon } from "../eye-icon.js";
import { colourDot } from "./colour-picker.js";

let expanded = "";

function listRow(list, settings, actions) {
  const { colour, shown, move = true } = settings.lists[list.id] ?? { shown: true };
  const open = expanded === list.id;
  const dot = colourDot({
    id: `list-${list.id}`, label: `Colour of ${list.title}`, value: colour,
    onPick: (next) => actions.changeList(list.id, { colour: next }), draw: actions.draw,
  });
  const eye = element("button", {
    type: "button", class: "eye", "data-focus": `eye-${list.id}`,
    "aria-label": `Show ${list.title}`, "aria-pressed": String(shown),
    onclick: () => actions.changeList(list.id, { shown: !shown }),
  }, eyeIcon(shown));
  const toggle = element("button", {
    type: "button", class: "list-name", "data-focus": `list-options-${list.id}`, "aria-expanded": String(open),
    onclick: () => {
      expanded = open ? "" : list.id;
      actions.draw();
    },
  }, element("b", { text: list.title }), element("span", { class: "dim", text: `${list.open} open` }));

  return element("li", { class: shown ? "list" : "list off" }, dot, toggle, eye,
    open && element("div", { class: "list-options" }, element("span", { text: "Move when unfinished" }),
      switchControl({ id: `move-${list.id}`, label: `Move unfinished tasks of ${list.title}`, isOn: move,
        onChange: (next) => actions.changeList(list.id, { move: next }) })));
}

export const listsView = (lists, settings, actions) => element("ul", {}, ...lists.map((list) => listRow(list, settings, actions)));
