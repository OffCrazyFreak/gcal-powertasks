import { ask } from "../shared/messages.js";
import { COLOUR_MENU_CSS } from "../ui/colour-menu.js";
import { redraw } from "../ui/controls.js";
import { element } from "../ui/dom.js";
import { createActions } from "./actions.js";
import { latestOnly } from "./latest.js";
import { backupSection } from "./settings-backup.js";
import { clientSection } from "./settings-client.js";
import { closeListMenu, listsSection } from "./settings-lists.js";
import { hidingSection, lookSection } from "./settings-look.js";
import { movingSection } from "./settings-moving.js";
import { progressSection } from "./settings-progress.js";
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
    if (link.getAttribute("href") === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

async function read() {
  return Promise.all([ask("readOverview"), shortcutsSection(), ask("describeClient")]);
}

function show([overview, shortcuts, client]) {
  fill("lists", [...listsSection(overview, actions), clientSection({ client }, actions)]);
  fill("look", lookSection(overview, actions));
  fill("hiding", hidingSection(overview, actions));
  fill("moving", movingSection(overview, actions));
  fill("progress", progressSection(overview, actions));
  fill("shortcuts", shortcuts);
  fill("backup", backupSection(overview, actions));
}

// A function declaration, because createActions takes it before this line runs.
function draw() {
  return redrawLatest();
}

const redrawLatest = latestOnly(read, show);

document.head.append(element("style", { text: COLOUR_MENU_CSS }));
window.addEventListener("hashchange", markCurrent);
document.addEventListener("keydown", (event) => {
  const closed = event.key === "Escape" && closeListMenu();

  if (!closed) return;
  document.querySelector(`[data-focus="colour-${CSS.escape(closed)}"]`)?.focus();
  draw();
});
// A click on another control redraws by itself where it needs to.
document.addEventListener("click", (event) => {
  if (event.target.closest(".powertasks-menu, .dot")) return;
  if (closeListMenu() && !event.target.closest("button, input, summary, a")) draw();
});
// The style preview reads the theme's colours when drawn.
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
markCurrent();
draw();
