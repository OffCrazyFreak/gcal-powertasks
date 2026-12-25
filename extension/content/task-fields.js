import { isTypedOut } from "../shared/dates.js";
import { PRIORITIES, priorityMark } from "../shared/priority.js";
import { element } from "../ui/dom.js";

// A date field changes with every digit typed, so it is saved once typing pauses.
const PAUSE_MS = 800;

function priorityButtons(current, onPick) {
  const choices = [...Object.entries(PRIORITIES), ["", { label: "None" }]];

  return element("div", { class: "powertasks-levels", role: "group", "aria-label": "Priority" }, ...choices.map(([value, { label }]) =>
    element("button", {
      type: "button", "data-focus": `priority-${value}`, "aria-pressed": String(value === (current ?? "")),
      // Only a person's own click counts, not one a page script makes up.
      onclick: (event) => event.isTrusted && onPick(value || null),
    }, value && element("img", { alt: "", src: `data:image/svg+xml,${encodeURIComponent(priorityMark(value))}` }),
    element("span", { text: label }))));
}

// The priority and deadline of one task, shown in its details popup.
export function taskFields(task, priority, { onPriority, onDeadline }) {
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
    element("p", { text: "Priority" }), priorityButtons(priority, (value) => onPriority(task.id, value)),
    element("label", {}, element("span", { text: "Deadline" }), input), problem);
}
