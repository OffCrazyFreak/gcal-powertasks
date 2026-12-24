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

// Restarting a repeat replaces its earlier copies, so only the newest one is moved.
export function restartRepeats(tasks, today) {
  const newest = new Map();

  for (const task of tasks) {
    if (canRestart(task, today) && !(newest.get(repeatKey(task))?.scheduledDate >= task.scheduledDate)) newest.set(repeatKey(task), task);
  }

  return tasks.flatMap((task) => {
    if (!canRestart(task, today)) return [task];

    return newest.get(repeatKey(task)) === task ? [{ ...task, isSeries: true }] : [];
  });
}
