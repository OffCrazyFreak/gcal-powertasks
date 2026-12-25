export function dayKey(date) {
  const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()];

  return parts.map((part) => String(part).padStart(2, "0")).join("-");
}

// 2026-12-24 14:05, the same on every system.
export function stampLabel(time) {
  const date = new Date(time);

  return `${dayKey(date)} ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

// A date field reports every digit typed into its year, so 2026 first arrives as 0002.
export const isTypedOut = (day) => day === "" || day >= "2000";

export function shiftDay(day, by) {
  const date = new Date(`${day}T00:00:00Z`);

  date.setUTCDate(date.getUTCDate() + by);

  return date.toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / (24 * 60 * 60 * 1000));
}

// "since Tue" within a week, "since 3 Dec" further back.
export function sinceLabel(day, today, lead = "since") {
  const format = day > shiftDay(today, -7) ? { weekday: "short" } : { day: "numeric", month: "short" };

  return `${lead} ${new Intl.DateTimeFormat("en-GB", { ...format, timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))}`;
}

// The first planned day is saved as { from, to }, and by older versions as the day alone.
export const firstDayOf = (noted) => (typeof noted === "string" ? noted : noted?.from);
