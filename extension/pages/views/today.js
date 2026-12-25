import { searchTasks, todayGroups } from "../../shared/task-groups.js";
import { element } from "../../ui/dom.js";
import { taskRow } from "./task-row.js";

const MOST_FOUND = 50;

function group(title, tasks, { settings, today }, action, kind = "") {
  if (!tasks.length) return [];

  return [element("h2", { class: kind }, element("span", { text: title }), action),
    element("ul", { class: "scroll" }, ...tasks.map((task) => taskRow(task, settings, today)))];
}

export function todayView(data, { onMoveAll, onAdd }) {
  const { late, today } = todayGroups(data.tasks, data.settings, data.today);
  const moveAll = onMoveAll && element("button", { type: "button", class: "text", "data-focus": "move-all", text: "Move to today", onclick: onMoveAll });

  return element("div", { class: "today" },
    ...group("Late", late, data, moveAll, "late"),
    ...group("Today", today, data),
    !late.length && !today.length && element("p", { class: "empty dim", text: "Nothing left for today" }),
    element("button", { type: "button", class: "text add", "data-focus": "add", text: "+ Add a task", onclick: onAdd }));
}

export function searchView({ tasks, settings, today }, query) {
  const found = searchTasks(tasks, query, settings);
  const count = `${found.length} ${found.length === 1 ? "task" : "tasks"} in all lists`;

  return element("div", { class: "found" },
    element("p", { class: "empty dim", role: "status", text: found.length > MOST_FOUND ? `${count}, showing ${MOST_FOUND}` : count }),
    element("ul", { class: "scroll" }, ...found.slice(0, MOST_FOUND).map((task) => taskRow(task, settings, today))));
}
