import { searchTasks } from "../../shared/task-groups.js";
import { ask } from "../../shared/messages.js";
import { element } from "../../ui/dom.js";
import { shortDay, taskRow } from "./task-row.js";

const MOST_SHOWN = 100;
const count = (number) => `${number} ${number === 1 ? "task" : "tasks"}`;

// The tab for changing several tasks at once, with Undo for what can be taken back.
export function createSelectView({ draw }) {
  const picked = new Set();
  let note = null;
  // A day or list chosen but not yet applied, as typing and arrow keys change a field step by step.
  let pending = null;
  let isBusy = false;
  let isDeleting = false;

  async function run(type, payload) {
    // A second press before the redraw would record the new day as the old one.
    if (isBusy) return;
    isBusy = true;
    draw();
    try {
      await ask(type, payload);
      picked.clear();
    } catch (error) {
      note = { text: error.message, undo: [], isWarning: true };
    }
    isBusy = false;
    isDeleting = false;
    pending = null;
    draw();
  }

  const change = (action, value) => run("changeTasks", { ids: [...picked], action, value });
  const show = (lastChange) => {
    note = lastChange ?? null;
    draw();
  };

  chrome.storage.session.get("lastChange").then(({ lastChange }) => show(lastChange));
  chrome.storage.onChanged.addListener((changes, area) => area === "session" && "lastChange" in changes && show(changes.lastChange.newValue));

  function box(task) {
    const isOn = picked.has(task.id);

    return element("button", {
      type: "button", class: "box", role: "checkbox", "data-focus": `pick-${task.id}`,
      "aria-checked": String(isOn), "aria-label": task.title, text: isOn ? "✓" : "", disabled: isBusy,
      onclick: () => {
        if (isOn) picked.delete(task.id);
        else picked.add(task.id);
        isDeleting = false;
        draw();
      },
    });
  }

  function choose(action, value, label) {
    pending = value ? { action, value, label } : null;
    draw();
  }

  function bar({ lists, tasks }) {
    const assigned = tasks.filter(({ id, isAssigned }) => isAssigned && picked.has(id)).length;
    const day = element("input", {
      type: "date", min: "2000-01-01", "aria-label": "Change date", "data-focus": "new-day",
      value: pending?.action === "date" ? pending.value : "",
      // A half typed year is left alone, so a redraw does not clear the field.
      onchange: ({ target }) => (!target.value || target.value >= "2000") && choose("date", target.value, target.value && shortDay(target.value)),
    });
    const list = element("select", {
      "aria-label": "Move to list", "data-focus": "new-list",
      onchange: ({ target }) => choose("list", target.value, target.selectedOptions[0].textContent),
    }, element("option", { value: "", text: "Move to list" }),
    ...lists.map(({ id, title }) => element("option", { value: id, text: title, selected: pending?.value === id })));
    const remove = element("button", {
      type: "button", class: "text danger", "data-focus": "delete", text: isDeleting ? `Delete ${count(picked.size)} for good?` : "Delete",
      onclick: (event) => {
        // A double click must not confirm itself.
        if (event.detail > 1) return;
        if (isDeleting) return change("delete");
        isDeleting = true;
        draw();
      },
    });
    const apply = pending && element("button", {
      type: "button", class: "tonal", "data-focus": "apply", text: `Move to ${pending.label}`,
      onclick: () => change(pending.action, pending.value),
    });

    return element("div", { class: "bar" }, element("p", { text: `${picked.size} selected` }),
      isDeleting && assigned > 0 && element("p", { class: "caution", role: "alert", text: `${count(assigned)} came from Google Docs or Chat and will be deleted there too.` }),
      element("div", {}, element("button", { type: "button", class: "tonal", "data-focus": "done", text: "Done", onclick: () => change("done") }), day, list, remove, apply));
  }

  // Taken now: the note can change before the press.
  function undoButton({ batch }) {
    return element("button", { type: "button", class: "text", "data-focus": "undo-change", text: "Undo", onclick: () => run("undoChanges", { batch }) });
  }

  function render(data, query) {
    const shown = data.tasks.filter(({ list }) => data.settings.reveal || data.settings.lists[list]?.shown !== false);
    const open = searchTasks(shown, query, data.settings).filter((task) => !task.done);
    // Undated tasks go last, as they have no day to be late on.
    const rows = [...open.filter(({ due }) => due), ...open.filter(({ due }) => !due)].slice(0, MOST_SHOWN);

    for (const id of picked) if (!rows.some((task) => task.id === id)) picked.delete(id);

    return element("div", { class: "select" },
      element("ul", { class: "scroll" }, ...rows.map((task) => taskRow(task, data.settings, data.today, box(task)))),
      !rows.length && element("p", { class: "empty dim", text: "No open tasks" }),
      isBusy ? element("div", { class: "note", role: "status" }, element("p", { text: "Working…" })) : picked.size > 0 && bar(data),
      !isBusy && note && element("div", { class: `note ${note.isWarning ? "warning" : ""}`, role: "status" }, element("p", { text: note.text }),
        note.undo.length > 0 && undoButton(note)));
  }

  return { render };
}
