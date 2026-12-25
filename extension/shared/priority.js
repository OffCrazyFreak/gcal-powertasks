// Google Tasks has no priority field, so PowerTasks keeps its own, by task id.
export const PRIORITIES = {
  urgent: { label: "Urgent", colour: "#d1242f", bars: 4 },
  high: { label: "High", colour: "#bf8700", bars: 3 },
  medium: { label: "Medium", colour: "#1a7f37", bars: 2 },
  low: { label: "Low", colour: "#0969da", bars: 1 },
};

export const isPriority = (value) => typeof value === "string" && Object.hasOwn(PRIORITIES, value);

export const rankOf = (priority) => PRIORITIES[priority]?.bars ?? 0;

// Four signal bars on a white tag, readable on any list colour and without telling colours apart.
export function priorityMark(priority) {
  const { colour, bars } = PRIORITIES[priority];
  const drawn = [0, 1, 2, 3].map((index) => `<rect x="${3 + index * 3.6}" y="${11 - index * 3}" width="2.6" height="${3 + index * 3}" rx="1" fill="${index < bars ? colour : "#d5d8dc"}"/>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="16" viewBox="0 0 20 16"><rect width="20" height="16" rx="4" fill="#fff"/>${drawn.join("")}</svg>`;
}

export const priorityMarkUrl = (priority) => `url("data:image/svg+xml,${encodeURIComponent(priorityMark(priority))}")`;
