export function dayKey(date) {
  const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()];

  return parts.map((part) => String(part).padStart(2, "0")).join("-");
}
