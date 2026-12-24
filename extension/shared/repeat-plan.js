const WEEKDAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

// Google refuses a start outside the days of a repeat with several weekdays, and one past its end.
export function canRestart({ recurrenceRule }, today) {
  if (!recurrenceRule) return false;

  const days = recurrenceRule.weeklySchedule?.daysOfWeek ?? [];
  const weekday = WEEKDAYS[new Date(`${today}T00:00:00Z`).getUTCDay()];

  return (days.length < 2 || days.includes(weekday)) && !(recurrenceRule.endDate < today);
}

// The tool server names no series, so copies alike in list, title, time and rule are taken as one.
const repeatKey = ({ taskListId, title, scheduledTime, recurrenceRule }) => JSON.stringify([taskListId, title, scheduledTime, recurrenceRule]);

// Two copies on one day may be two different repeats, so such copies are never restarted.
function seriesOf(tasks) {
  const series = new Map();

  for (const task of tasks) series.set(repeatKey(task), [...(series.get(repeatKey(task)) ?? []), task]);
  for (const [key, copies] of series) {
    if (new Set(copies.map((copy) => copy.scheduledDate)).size < copies.length) series.delete(key);
  }

  return series;
}

// Restarting a repeat replaces its earlier copies, so only the newest one is moved.
export function restartRepeats(tasks, today) {
  const series = seriesOf(tasks.filter((task) => canRestart(task, today)));

  return tasks.flatMap((task) => {
    const copies = canRestart(task, today) && series.get(repeatKey(task));

    if (!copies) return [task];

    return copies.every((copy) => copy.scheduledDate <= task.scheduledDate) ? [{ ...task, isSeries: true }] : [];
  });
}
