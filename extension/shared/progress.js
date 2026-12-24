import { shiftDay } from "./dates.js";

export const WEEKS = 12;

// Weeks start on Monday.
export function mondayOf(day) {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();

  return shiftDay(day, -((weekday + 6) % 7));
}

// Counts of finished tasks: today, per week for the last twelve, and per list over those weeks.
export function summarise(tasks, today) {
  const thisWeek = mondayOf(today);
  const weeks = Array.from({ length: WEEKS }, (_, index) => ({ start: shiftDay(thisWeek, -7 * (WEEKS - 1 - index)), count: 0 }));
  const lists = new Map();
  let todayCount = 0;

  for (const { completed, list } of tasks) {
    if (!completed || completed > today || completed < weeks[0].start) continue;

    weeks.findLast(({ start }) => start <= completed).count += 1;
    lists.set(list, (lists.get(list) ?? 0) + 1);
    if (completed === today) todayCount += 1;
  }

  return { today: todayCount, week: weeks.at(-1).count, weeks, byList: Object.fromEntries(lists) };
}
