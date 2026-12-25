import { sinceLabel, dayKey } from "../shared/dates.js";
import { ask } from "../shared/messages.js";
import { element } from "../ui/dom.js";

const count = (number) => `${number} ${number === 1 ? "task" : "tasks"}`;

function taskList(tasks) {
  const today = dayKey(new Date());

  return element("ol", {}, ...tasks.map(({ title, from }) =>
    element("li", {}, element("b", { text: title }), element("span", { text: sinceLabel(from, today) }))));
}

function note(text, buttons, list, kind = "") {
  return element("div", { class: `note ${kind}`, role: "status" }, element("p", { text }),
    ...buttons.map(([label, onclick]) => element("button", { type: "button", class: label === "Move to today" ? "tonal" : "text", text: label, "data-focus": label, onclick })),
    list);
}

// The toolbar menu's part about unfinished tasks: preview, move, Undo and what stayed.
export function createMoveNotes({ draw, actions }) {
  let state = null;
  let failure = "";
  let opened = "";
  let isBusy = false;
  let loads = 0;

  async function load() {
    loads += 1;

    const mine = loads;
    const [next, problem] = await ask("readMoveState").then((read) => [read, read.moveError], (error) => [state, error.message]);

    // A slower, older answer must not replace a newer one.
    if (mine !== loads) return;
    state = next;
    failure = problem;
    draw();
  }

  async function run(type) {
    isBusy = true;
    opened = "";
    draw();
    await actions.run(type);
    isBusy = false;
    await load();
  }

  const toggle = (name) => () => {
    opened = opened === name ? "" : name;
    draw();
  };

  // True when everything that would move is in the list shown, so its own button is enough.
  const isAllListed = (listed) => Boolean(state?.preview?.moves.length) && state.preview.moves.every(({ webId }) => listed.has(webId));

  function render({ listed = new Set() } = {}) {
    if (isBusy) return [note("Working…", [])];

    const { lastMove, preview } = state ?? {};
    const notes = [];

    if (failure) notes.push(note(failure, [["Dismiss", () => run("dismissMoveError")]], null, "warning"));
    if (lastMove) {
      const time = new Date(lastMove.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

      notes.push(note(`Moved ${count(lastMove.moves.length)} to today at ${time}`, [["Undo", () => run("undoMove")]]));
    }
    // Left out only when the list above shows all of it; hidden lists move too.
    if (preview?.moves.length && !isAllListed(listed)) {
      const isOpen = opened === "moves";

      notes.push(note(`${count(preview.moves.length)} unfinished from earlier days`,
        isOpen ? [["Move to today", () => run("moveNow")], ["Close", toggle("moves")]] : [["Review", toggle("moves")]],
        isOpen && taskList(preview.moves)));
    }
    if (preview?.older.length) {
      const isOpen = opened === "older";

      notes.push(note(`${preview.older.length}${preview.hasMoreOlder ? "+ tasks" : preview.older.length === 1 ? " task" : " tasks"} older than ${preview.maxAge} days not moved`,
        [[isOpen ? "Close" : "Review", toggle("older")]], isOpen && taskList(preview.older)));
    }

    return notes;
  }

  return { load, render, isAllListed };
}
