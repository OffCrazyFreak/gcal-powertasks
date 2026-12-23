import { findTask, parseChipKey } from "./calendar-format.js";

export function indexTasks(tasks) {
  return new Map(tasks.flatMap((task) => task.forms.map((form) => [form, task])));
}

export function taskForChip(key, tasksByForm) {
  const chip = parseChipKey(key);

  return chip ? findTask(chip.id, tasksByForm) : undefined;
}

// An id match wins over an earlier title match, which is only a fallback.
export function resolveChips(chips, { byForm, byId, byTitle }) {
  const matched = new Map();
  const unmatched = [];
  let fromTitles = 0;

  for (const chip of chips) {
    const byIdForm = taskForChip(chip.key, byForm);
    const task = byIdForm ?? byId.get(byTitle.get(chip.key));

    if (!task) unmatched.push(chip);
    else matched.set(chip.key, task);
    if (task && !byIdForm) fromTitles += 1;
  }

  return { matched, unmatched, fromTitles };
}
