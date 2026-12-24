import { daysBetween, sinceLabel } from "../../shared/dates.js";
import { PRIORITIES, priorityMark } from "../../shared/priority.js";
import { colourFor } from "../../shared/settings.js";
import { element } from "../../ui/dom.js";

const FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", weekday: "short", timeZone: "UTC" });

export const shortDay = (day) => FORMAT.format(new Date(`${day}T00:00:00Z`));

export function dayLabel({ due, done }, today) {
  if (done) return "done";
  if (!due) return "";
  if (due < today) return sinceLabel(due, today);

  const ahead = daysBetween(today, due);

  return ahead === 0 ? "today" : ahead === 1 ? "tomorrow" : shortDay(due);
}

export function dot(task, settings) {
  const node = element("i", { class: "dot" });

  node.style.background = colourFor(task, settings) ?? "";

  return node;
}

function mark(priority) {
  const name = `${PRIORITIES[priority].label} priority`;

  return element("img", { class: "mark", alt: name, title: name, src: `data:image/svg+xml,${encodeURIComponent(priorityMark(priority))}` });
}

export function taskRow(task, settings, today, lead = dot(task, settings)) {
  const priority = settings.priorities[task.id];

  return element("li", { class: task.done ? "off" : "" }, lead, element("b", { text: task.title || "(no title)", title: task.title }),
    priority && mark(priority), element("span", { class: "dim", text: dayLabel(task, today) }));
}
