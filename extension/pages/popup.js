import { ask } from "../shared/messages.js";
import { redraw, switchControl } from "../ui/controls.js";
import { termsLine } from "../ui/terms-line.js";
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

// A passing look at what the settings hide, the same as the keyboard shortcut.
function peek({ hideDone, hidePast, reveal, lists }) {
  if (!reveal && !hideDone && !hidePast && !Object.values(lists).some(({ shown }) => shown === false)) return null;

  return element("p", { class: "peek" }, element("button", {
    type: "button", class: "text", "data-focus": "reveal", text: reveal ? "Hide hidden items again" : "Show hidden items",
    onclick: () => actions.change({ reveal: !reveal }),
  }));
}

function footer(page, isOn) {
  const count = page?.coloured ?? 0;
  const coloured = `${count} ${count === 1 ? "task" : "tasks"} coloured on this page`;
  const text = !isOn ? "Colours are off" : !page ? "Open or reload Google Calendar" : coloured;

  return element("footer", {},
    element("span", { class: "dim" }, element("u", { class: isOn && count ? "" : "idle" }), text),
    element("button", { type: "button", class: "text", text: "Settings", onclick: () => chrome.runtime.openOptionsPage() }));
}

// Firefox lets people take a site permission away, and nothing works without this one.
const CALENDAR = { origins: ["https://calendar.google.com/*"] };

function progressLine({ today, week }, { dailyGoal }) {
  const goal = dailyGoal ? `${today} of ${dailyGoal} today` : `${today} done today`;
  const text = `${goal}, ${week} this week${dailyGoal && today >= dailyGoal ? " · goal reached" : ""}`;

  return element("p", { class: "progress dim", text });
}

function show([{ settings, lists, sync, isConnected, isAccessRemoved, progress }, page, isAllowed]) {
  const problem = error || sync.error;

  redraw(root,
    element("header", {}, element("h1", { text: "PowerTasks" }),
      switchControl({ id: "enabled", label: "Task colours", isOn: settings.enabled, onChange: (enabled) => actions.change({ enabled }) })),
    element("ul", {}, ...lists.map((list) => listRow(list, settings))),
    isConnected && !lists.length && !problem && element("p", { class: "empty dim", text: "No task lists yet" }),
    isConnected && settings.showProgress && progressLine(progress, settings),
    peek(settings),
    !isAllowed && note("Allow PowerTasks to work on Google Calendar.", "Allow", async () => {
      await chrome.permissions.request(CALENDAR);
      draw();
    }, "warning"),
    !isConnected && note(isAccessRemoved ? "Access was removed in your Google account." : "Connect Google Tasks to colour your tasks.", "Connect Google Tasks", () => actions.run("connect")),
    !isConnected && termsLine(),
    isConnected && problem && note(problem, "Try again", () => actions.run("refreshAll"), "warning"),
    !isConnected && error && note(error, "", null, "warning"),
    ...(isConnected ? moveNotes.render() : []),
    page?.warning && warningNote(page),
    footer(page, settings.enabled));
}

function read() {
  return Promise.all([ask("readOverview"), readCalendarStatus({ active: true, currentWindow: true }),
    chrome.permissions.contains(CALENDAR)]);
}

// A function declaration, because createActions takes it before this line runs.
function draw() {
  return redrawLatest();
}

const redrawLatest = latestOnly(read, show);

draw();
moveNotes.load();
// Tasks ticked off elsewhere since the last read should count too.
ask("refresh").catch(() => {});
