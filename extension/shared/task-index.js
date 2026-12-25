import { findTask, parseChipKey } from "./calendar-format.js";

export function indexTasks(tasks) {
  return new Map(tasks.flatMap((task) => task.forms.map((form) => [form, task])));
}

export function taskForChip(key, tasksByForm) {
  const chip = parseChipKey(key);

  return chip ? findTask(chip.id, tasksByForm) : undefined;
}

// A borrowed copy lends its list and colour; its state belongs to another day.
function titleTask(found, byId) {
  const task = byId.get(found?.id);

  return task && found.isCopy ? { ...task, done: false, deadline: "", since: "", isCopy: true } : task;
}

// An id match wins over an earlier title match, which is only a fallback.
export function resolveChips(chips, { byForm, byId, byTitle }) {
  const matched = new Map();
  const unmatched = [];
  let fromTitles = 0;

  for (const chip of chips) {
    const byIdForm = taskForChip(chip.key, byForm);
    const task = byIdForm ?? titleTask(byTitle.get(chip.key), byId);

    if (!task) unmatched.push(chip);
    else matched.set(chip.key, task);
    if (task && !byIdForm) fromTitles += 1;
  }

  return { matched, unmatched, fromTitles };
}
