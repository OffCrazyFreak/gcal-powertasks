// "14:30", "2:30pm" or nothing for an all-day event, as minutes into the day.
export function clockMinutes(text) {
  const found = text.match(/(\d{1,2})(?::(\d{2}))?\s*([ap])?/i);

  if (!found) return 0;

  const [, hour, minute = "0", half] = found;
  const hours = half ? (Number(hour) % 12) + (half.toLowerCase() === "p" ? 12 : 0) : Number(hour);

  return hours * 60 + Number(minute);
}

// Days are Calendar's own "20261224". An all-day event may end on the day it starts.
export function isAfter(end, start) {
  if (end.day !== start.day) return end.day > start.day;

  return end.time ? clockMinutes(end.time) > clockMinutes(start.time) : true;
}
