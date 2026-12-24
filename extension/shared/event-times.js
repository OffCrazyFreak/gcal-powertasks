// "14:30", "14.30", "2:30pm" or nothing for an all-day event, as minutes into the day.
export function clockMinutes(text) {
  const found = text.match(/(\d{1,2})(?:[:.](\d{2}))?\s*([ap])?/i);

  if (!found) return 0;

  const [, hour, minute = "0", half] = found;
  const hours = half ? (Number(hour) % 12) + (half.toLowerCase() === "p" ? 12 : 0) : Number(hour);

  return hours * 60 + Number(minute);
}

// A moment is Calendar's own day, "20261224", and the time as shown.
function minutesAt({ day, time }) {
  const date = Date.UTC(day.slice(0, 4), day.slice(4, 6) - 1, day.slice(6, 8));

  return date / 60000 + clockMinutes(time);
}

const lengthOf = ({ start, end }) => minutesAt(end) - minutesAt(start);

const isSame = (one, other) => one.day === other.day && one.time === other.time;

// What to do about the editor's times, given those last settled: "restore" the end, "wait" or "take" them as they are.
export function judgeChange(before, now) {
  if (isSame(before.start, now.start)) return "take";
  // Switching all-day on or off changes what the times mean.
  if (Boolean(before.start.time) !== Boolean(now.start.time)) return "take";
  if (isSame(before.end, now.end)) return "wait";

  // Calendar drags the end by keeping the length; another length means someone chose the end.
  const isDragged = lengthOf(before) === lengthOf(now);
  const gap = minutesAt(before.end) - minutesAt(now.start);
  // An all-day event may end on the day it starts, and a timed one must end later.
  const isStillAfter = now.start.time ? gap > 0 : gap >= 0;

  return isDragged && isStillAfter ? "restore" : "take";
}
