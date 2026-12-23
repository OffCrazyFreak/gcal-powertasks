import { ask } from "../shared/messages.js";
import { redraw, switchControl } from "../ui/controls.js";
import { element } from "../ui/dom.js";
import { createActions } from "./actions.js";
import { readCalendarStatus } from "./calendar-status.js";
import { eyeIcon } from "./eye-icon.js";
import { latestOnly } from "./latest.js";
import { createMoveNotes } from "./move-notes.js";

const root = document.getElementById("popup");
let error = "";

const actions = createActions({ draw, showError: (message) => { error = message; } });
const moveNotes = createMoveNotes({ draw, actions });

function listRow(list, settings) {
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

function note(text, label, onclick, kind = "") {
  return element("div", { class: `note ${kind}`, role: "status" }, element("p", { text }),
    label && element("button", { type: "button", class: "text", text: label, onclick }));
}

function warningNote(page) {
  const copy = async (event) => {
    await navigator.clipboard.writeText(page.diagnostics);
    event.target.textContent = "Copied";
  };

  return note(page.warning.message, "Copy diagnostics", copy, "warning");
}

function footer(page) {
  const count = page?.coloured ?? 0;
  const text = !page ? "Open or reload Google Calendar" : `${count} ${count === 1 ? "task" : "tasks"} coloured on this page`;

  return element("footer", {},
    element("span", { class: "dim" }, element("u", { class: count ? "" : "idle" }), text),
    element("button", { type: "button", class: "text", text: "Settings", onclick: () => chrome.runtime.openOptionsPage() }));
}

function show([{ settings, lists, sync, isConnected }, page]) {
  const problem = error || sync.error;

  redraw(root,
    element("header", {}, element("h1", { text: "gCal PowerTasks" }),
      switchControl({ id: "enabled", label: "Task colours", isOn: settings.enabled, onChange: (enabled) => actions.change({ enabled }) })),
    element("ul", {}, ...lists.map((list) => listRow(list, settings))),
    !isConnected && note("Connect Google Tasks to colour your tasks.", "Connect Google Tasks", () => actions.run("connect")),
    isConnected && problem && note(problem, "Try again", () => actions.run("refreshAll"), "warning"),
    !isConnected && error && note(error, "", null, "warning"),
    ...(isConnected ? moveNotes.render() : []),
    page?.warning && warningNote(page),
    footer(page));
}

function read() {
  return Promise.all([ask("readOverview"), readCalendarStatus({ active: true, currentWindow: true })]);
}

// A function declaration, because createActions takes it before this line runs.
function draw() {
  return redrawLatest();
}

const redrawLatest = latestOnly(read, show);

draw();
moveNotes.load();
