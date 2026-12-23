import { ask } from "../shared/messages.js";
import { COLOUR_MENU_CSS } from "../ui/colour-menu.js";
import { redraw } from "../ui/controls.js";
import { element } from "../ui/dom.js";
import { createActions } from "./actions.js";
import { backupSection } from "./settings-backup.js";
import { listsSection } from "./settings-lists.js";
import { lookSection } from "./settings-look.js";
import { shortcutsSection } from "./settings-shortcuts.js";

const message = document.getElementById("message");
const actions = createActions({
  draw,
  showError: (text) => {
    message.textContent = text;
    message.hidden = !text;
  },
});

function fill(id, children) {
  redraw(document.querySelector(`#${id} > div`), ...children);
}

function markCurrent() {
  const current = location.hash || "#lists";

  for (const link of document.querySelectorAll("nav a")) {
    link.toggleAttribute("aria-current", link.getAttribute("href") === current);
  }
}

async function draw() {
  const overview = await ask("readOverview");

  fill("lists", listsSection(overview, actions));
  fill("look", lookSection(overview, actions));
  fill("shortcuts", await shortcutsSection());
  fill("backup", backupSection(overview, actions));
}

document.head.append(element("style", { text: COLOUR_MENU_CSS }));
window.addEventListener("hashchange", markCurrent);
markCurrent();
draw();
