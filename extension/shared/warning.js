// A finished or past task may be tucked into Calendar's own summary, so only open ones from today on count.
function expectsChips({ tasks, settings, view, today }) {
  // Month view is passed as no view, as it can tuck every task behind "+N more".
  if (!view || view.date < today) return false;

  return tasks.some((task) => !task.done && task.due === view.date && settings.lists[task.list]?.shown !== false);
}

export function warningFor({ lost, isUnpainted, chipCount, isRead, settings, tasks, view, today }) {
  if (!settings.enabled || !isRead) return null;

  if (lost > 0) {
    const what = lost === 1 ? "1 task on this page has" : `${lost} tasks on this page have`;

    return { kind: "unmatched", message: `${what} no colour. Google Calendar may have changed.` };
  }
  if (isUnpainted) {
    return { kind: "unpainted", message: "Tasks on this page cannot be coloured. Google Calendar may have changed." };
  }
  if (chipCount === 0 && expectsChips({ tasks, settings, view, today })) {
    return { kind: "noChips", message: "Tasks are planned for this day, but none were found on the page. Check that Tasks is ticked in the Calendar sidebar." };
  }

  return null;
}
