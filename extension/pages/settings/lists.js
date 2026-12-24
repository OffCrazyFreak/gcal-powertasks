import { stampLabel } from "../../shared/dates.js";
import { createColourMenu } from "../../ui/colour-menu.js";
import { switchControl } from "../../ui/controls.js";
import { element } from "../../ui/dom.js";
import { termsLine } from "../../ui/terms-line.js";
import { settingRow } from "./setting-row.js";

let openList = "";

// Hides the menu without redrawing, which would undo what the same click just changed. Returns its list.
export function closeListMenu() {
  const closed = openList;

  openList = "";
  for (const menu of document.querySelectorAll("table .powertasks-menu")) menu.hidden = true;
  for (const dot of document.querySelectorAll("table .dot")) dot.setAttribute("aria-expanded", "false");

  return closed;
}

const LEAVING = "Disconnect Google Tasks? Saved tasks are deleted from this browser, and your other browsers are signed out too.";
const REMOVED = "Access was removed in your Google account. Connect again.";

function connectionRow({ isConnected, isAccessRemoved, sync }, actions) {
  const read = sync.readAt ? `Last read ${stampLabel(sync.readAt)}` : "Not read yet";
  const button = (text, type, kind) => element("button", {
    type: "button", class: kind, "data-focus": type, text, onclick: () => actions.run(type),
  });

  return settingRow("Google Tasks", isConnected ? sync.error || read : isAccessRemoved ? REMOVED : "Not connected", element("span", { class: "buttons" },
    isConnected && button("Read again", "refreshAll", "tonal"),
    button(isConnected ? "Connect again" : "Connect Google Tasks", "connect", isConnected ? "text" : "tonal"),
    isConnected && element("button", {
      type: "button", class: "text", "data-focus": "disconnect", text: "Disconnect",
      onclick: () => confirm(LEAVING) && actions.run("disconnect"),
    })), Boolean(isConnected ? sync.error : isAccessRemoved));
}

function listRow(list, settings, actions) {
  const { colour, shown, move = true } = settings.lists[list.id] ?? { shown: true };
  const menu = createColourMenu({ id: `swatch-${list.id}`, value: colour, onPick: (next) => actions.changeList(list.id, { colour: next }) });
  const dot = element("button", {
    type: "button",
    class: "dot",
    "data-focus": `colour-${list.id}`,
    "aria-label": `Colour of ${list.title}`,
    "aria-expanded": String(openList === list.id),
    // Redrawing closes any other open menu and catches up on changes held back meanwhile.
    onclick: () => {
      openList = openList === list.id ? "" : list.id;
      actions.draw();
    },
  });

  dot.style.background = colour ?? "";
  menu.hidden = openList !== list.id;

  return element("tr", { class: shown ? "" : "off" },
    element("td", {}, dot, menu),
    element("td", { text: list.title }),
    element("td", {}, switchControl({
      id: `show-${list.id}`, label: `Show ${list.title}`, isOn: shown, onChange: (next) => actions.changeList(list.id, { shown: next }),
    })),
    element("td", {}, switchControl({
      id: `move-${list.id}`, label: `Move unfinished tasks of ${list.title}`, isOn: move, onChange: (next) => actions.changeList(list.id, { move: next }),
    })));
}

export function listsSection(overview, actions) {
  const { lists, settings } = overview;
  const head = element("tr", {}, ...["Colour", "List", "Show in Calendar", "Move when unfinished"].map((text) => element("th", { scope: "col", text })));

  return [
    connectionRow(overview, actions),
    termsLine(overview.isConnected),
    overview.isConnected && !lists.length && element("p", { class: "lead", text: "No task lists yet." }),
    lists.length > 0 && element("table", {}, head, ...lists.map((list) => listRow(list, settings, actions))),
  ];
}
