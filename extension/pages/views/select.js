import { isTypedOut } from "../../shared/dates.js";
import { searchTasks } from "../../shared/task-groups.js";
import { ask } from "../../shared/messages.js";
import { element } from "../../ui/dom.js";
import { taskRow } from "./task-row.js";

const MOST_SHOWN = 100;
const WORDS = { done: "marked done", date: "moved to another day", list: "moved to another list", delete: "deleted" };
const count = (number) => `${number} ${number === 1 ? "task" : "tasks"}`;

// The tab for changing several tasks at once, with Undo for what can be taken back.
export function createSelectView({ draw }) {
  const picked = new Set();
  let note = null;
  let isBusy = false;
  let isDeleting = false;

  async function run(type, payload, text) {
    isBusy = true;
    draw();
    try {
      const { undo, failed } = await ask(type, payload);

      note = { text: failed || text, undo: type === "changeTasks" ? undo : [], isWarning: Boolean(failed) };
    } catch (error) {
      note = { text: error.message, undo: [], isWarning: true };
    }
    await chrome.storage.session.set({ lastChange: note });
    picked.clear();
    isBusy = false;
    isDeleting = false;
    draw();
  }

  const change = (action, value) => run("changeTasks", { ids: [...picked], action, value }, `${count(picked.size)} ${WORDS[action]}`);

  // The note outlives the menu, which closes on any click outside it.
  chrome.storage.session.get("lastChange").then(({ lastChange }) => {
    note = lastChange ?? null;
    draw();
  });

  function box(task) {
    const isOn = picked.has(task.id);

    return element("button", {
      type: "button", class: "box", role: "checkbox", "data-focus": `pick-${task.id}`,
      "aria-checked": String(isOn), "aria-label": task.title, text: isOn ? "✓" : "",
      onclick: () => {
        if (isOn) picked.delete(task.id);
        else picked.add(task.id);
        isDeleting = false;
        draw();
      },
    });
  }

  function bar(lists) {
    const day = element("input", { type: "date", "aria-label": "Change date", "data-focus": "new-day", onchange: ({ target }) => target.value && isTypedOut(target.value) && change("date", target.value) });
    const list = element("select", { "aria-label": "Move to list", "data-focus": "new-list", onchange: (event) => event.target.value && change("list", event.target.value) },
      element("option", { value: "", text: "Move to list" }), ...lists.map(({ id, title }) => element("option", { value: id, text: title })));
    const remove = element("button", {
      type: "button", class: "text danger", "data-focus": "delete", text: isDeleting ? `Delete ${count(picked.size)} for good?` : "Delete",
      onclick: () => {
        if (isDeleting) return change("delete");
        isDeleting = true;
        draw();
      },
    });

    return element("div", { class: "bar" }, element("p", { text: `${picked.size} selected` }),
      element("div", {}, element("button", { type: "button", class: "tonal", "data-focus": "done", text: "Done", onclick: () => change("done") }), day, list, remove));
  }

  function render(data, query) {
    const open = searchTasks(data.tasks, query, data.settings).filter((task) => !task.done);
    // Undated tasks go last, as they have no day to be late on.
    const rows = [...open.filter(({ due }) => due), ...open.filter(({ due }) => !due)].slice(0, MOST_SHOWN);

    for (const id of picked) if (!rows.some((task) => task.id === id)) picked.delete(id);

    return element("div", { class: "select" },
      element("ul", { class: "scroll" }, ...rows.map((task) => taskRow(task, data.settings, data.today, box(task)))),
      !rows.length && element("p", { class: "empty dim", text: "No open tasks" }),
      isBusy ? element("div", { class: "note", role: "status" }, element("p", { text: "Working…" })) : picked.size > 0 && bar(data.lists),
      !isBusy && note && element("div", { class: `note ${note.isWarning ? "warning" : ""}`, role: "status" }, element("p", { text: note.text }),
        note.undo.length > 0 && element("button", { type: "button", class: "text", "data-focus": "undo-change", text: "Undo", onclick: () => run("undoChanges", { steps: note.undo }, "Put back") })));
  }

  return { render };
}
