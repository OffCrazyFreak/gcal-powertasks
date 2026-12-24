import { shiftDay } from "./dates.js";
import { rankOf } from "./priority.js";

const byDayThenRank = (priorities) => (a, b) => a.due.localeCompare(b.due)
  || rankOf(priorities[b.id]) - rankOf(priorities[a.id]) || a.title.localeCompare(b.title);

// Hidden lists stay out of the views, as they do out of Calendar.
const isShown = (task, { lists, reveal }) => reveal || lists[task.list]?.shown !== false;

export function todayGroups(tasks, settings, today) {
  const open = tasks.filter((task) => !task.done && task.due && isShown(task, settings));
  const order = byDayThenRank(settings.priorities);

  return { late: open.filter(({ due }) => due < today).sort(order), today: open.filter(({ due }) => due === today).sort(order) };
}

// Open tasks first; a finished one is still worth finding.
export function searchTasks(tasks, query, settings) {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const found = tasks.filter(({ title }) => words.every((word) => title.toLocaleLowerCase().includes(word)));
  const order = byDayThenRank(settings.priorities);

  return found.sort((a, b) => Number(a.done) - Number(b.done) || order(a, b));
}

// What the button in Calendar offers to move: the same age and list rules as the mover.
export function countMovable(tasks, { maxAge, lists }, today) {
  const oldest = shiftDay(today, -maxAge);

  return tasks.filter(({ done, due, list }) => !done && due && due < today && due >= oldest && lists[list]?.move !== false).length;
}
