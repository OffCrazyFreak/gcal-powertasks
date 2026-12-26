import { isTypedOut } from "../shared/dates.js";
import { PRIORITIES, priorityMark } from "../shared/priority.js";
import { element } from "../ui/dom.js";

// A date field changes with every digit typed, so it is saved once typing pauses.
const PAUSE_MS = 800;

function priorityField(current, onPick) {
  const choices = [...Object.entries(PRIORITIES), ["", { label: "None" }]];
  const icon = current
    ? element("img", { alt: "", src: `data:image/svg+xml,${encodeURIComponent(priorityMark(current))}` })
    : element("span", { "aria-hidden": "true", text: "⚐" });

  return element("label", {}, icon, element("span", { text: "Priority" }),
    element("select", {
      "data-focus": "priority",
      onchange: (event) => {
        if (event.isTrusted) onPick(event.target.value || null);
      },
    }, ...choices.map(([value, { label }]) =>
      element("option", { value, text: label, selected: value === (current ?? "") }))));
}

// The priority and deadline of one task, shown in its details popup.
export function taskFields(task, priority, { onPriority, onDeadline, hasDeadline }) {
  const field = priorityField(priority, (value) => onPriority(task.id, value));
  if (hasDeadline) return element("div", { class: "powertasks-fields" }, field);

  const problem = element("p", { role: "alert" });
  let timer = 0;
  // What was last sent, as the task shown can lag behind a save under way.
  let sent = task.deadline;
  let saved = task.deadline;

  function save(day) {
    if (day === sent || !isTypedOut(day)) return;
    sent = day;
    problem.textContent = "";
    onDeadline(task.id, day).then(() => { saved = day; }, (error) => {
      sent = saved;
      problem.textContent = error.message;
    });
  }

  const input = element("input", {
    type: "date", min: "2000-01-01", "data-focus": "deadline", "aria-label": "Deadline", value: task.deadline,
    onchange: (event) => {
      if (!event.isTrusted) return;
      clearTimeout(timer);
      timer = setTimeout(() => save(input.value), PAUSE_MS);
    },
  });

  return element("div", { class: "powertasks-fields" },
    field, element("label", {}, element("span", { "aria-hidden": "true", text: "◎" }),
      element("span", { text: "Deadline" }), input), problem);
}
