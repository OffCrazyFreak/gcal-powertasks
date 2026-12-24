import { isTypedOut } from "../shared/dates.js";
import { PRIORITIES, priorityMark } from "../shared/priority.js";
import { element } from "../ui/dom.js";

function priorityButtons(current, onPick) {
  const choices = [...Object.entries(PRIORITIES), ["", { label: "None" }]];

  return element("div", { class: "powertasks-levels", role: "group", "aria-label": "Priority" }, ...choices.map(([value, { label }]) =>
    element("button", { type: "button", "aria-pressed": String(value === (current ?? "")), onclick: () => onPick(value || null) },
      value && element("img", { alt: "", src: `data:image/svg+xml,${encodeURIComponent(priorityMark(value))}` }),
      element("span", { text: label }))));
}

// The priority and deadline of one task, shown in its details popup.
export function taskFields(task, priority, { onPriority, onDeadline }) {
  const problem = element("p", { role: "alert" });
  const input = element("input", {
    type: "date", "aria-label": "Deadline", value: task.deadline,
    onchange: ({ target }) => isTypedOut(target.value)
      && onDeadline(task.id, target.value).catch((error) => { problem.textContent = error.message; }),
  });

  return element("div", { class: "powertasks-fields" },
    element("p", { text: "Priority" }), priorityButtons(priority, (value) => onPriority(task.id, value)),
    element("label", {}, element("span", { text: "Deadline" }), input), problem);
}
