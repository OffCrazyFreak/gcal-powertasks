import { isColour, PALETTE } from "./colours.js";
import { isPriority } from "./priority.js";

export const STYLES = ["solid", "faded", "outline"];
export const CHOICES = { style: STYLES, lateStyle: ["tag", "text", "outline"], scrollNames: ["off", "hover", "always"], repeating: ["missed", "series", "off"], priorityMark: ["bars", "edge", "off"], startTab: ["today", "lists"] };
export const NUMBERS = { maxAge: [1, 365], moveHour: [0, 23], dailyGoal: [0, 50] };

// Calendar's own event colours, ordered so neighbouring lists stand apart; later lists take the rest of the palette.
const FIRST_COLOURS = ["#4285f4", "#0b8043", "#f4511e", "#8e24aa", "#f6bf26", "#039be5", "#e67c73", "#616161"];
const LIST_COLOURS = [...FIRST_COLOURS, ...PALETTE.map(({ colour }) => colour).filter((colour) => !FIRST_COLOURS.includes(colour))];

export const DEFAULTS = {
  enabled: true,
  style: "solid",
  lateStyle: "tag",
  scrollNames: "hover",
  repeating: "missed",
  priorityMark: "bars",
  startTab: "today",
  fadeFinished: true,
  deadlineWarning: true,
  hideDone: false,
  hidePast: false,
  keepTodayEvents: false,
  keepBirthdays: false,
  reveal: false,
  dueEdge: true,
  nameTooltip: true,
  strikeFinished: true,
  showWarnings: true,
  skipWeekends: false,
  moveHour: 0,
  showProgress: true,
  syncDrive: false,
  dailyGoal: 0,
  singleTaskColours: true,
  showFirstDay: true,
  // Both at once leave little of the name, so the priority wins by default.
  tagBesidePriority: false,
  taskFields: true,
  moveButton: true,
  quickAdd: true,
  panelButton: true,
  autoMove: false,
  moveDeadline: false,
  keepEventEnd: false,
  maxAge: 30,
  lists: {},
  taskColours: {},
  priorities: {},
};

// These describe this computer, so Drive never carries them to another.
export const LOCAL_ONLY = ["autoMove", "reveal", "syncDrive"];

export function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isNumberFor(field, value) {
  const [least, most] = NUMBERS[field];

  return Number.isInteger(value) && value >= least && value <= most;
}

const FLAGS = Object.keys(DEFAULTS).filter((field) => typeof DEFAULTS[field] === "boolean");

function isList(value) {
  return isRecord(value) && isColour(value.colour) && typeof value.shown === "boolean";
}

// Object.fromEntries keeps a "__proto__" key from an imported file harmless.
function pickValid(record, isValid, copy) {
  const entries = Object.entries(isRecord(record) ? record : {});

  return Object.fromEntries(entries.filter(([, value]) => isValid(value)).map(([key, value]) => [key, copy(value)]));
}

export function normaliseSettings(raw) {
  const source = isRecord(raw) ? raw : {};
  const flags = FLAGS.map((flag) => [flag, typeof source[flag] === "boolean" ? source[flag] : DEFAULTS[flag]]);

  return {
    ...Object.fromEntries(flags),
    ...Object.fromEntries(Object.entries(CHOICES).map(([field, options]) =>
      [field, options.includes(source[field]) ? source[field] : DEFAULTS[field]])),
    ...Object.fromEntries(Object.keys(NUMBERS).map((field) =>
      [field, isNumberFor(field, source[field]) ? source[field] : DEFAULTS[field]])),
    // Lists move by default, so only an opt-out is kept.
    lists: pickValid(source.lists, isList, ({ colour, shown, move }) => ({ colour, shown, ...(move === false && { move }) })),
    taskColours: pickValid(source.taskColours, isColour, (colour) => colour),
    priorities: pickValid(source.priorities, isPriority, (priority) => priority),
  };
}

export function applyPatch(settings, patch) {
  const lists = Object.entries(patch.lists ?? {}).map(([id, change]) => [id, { ...settings.lists[id], ...change }]);

  return normaliseSettings({
    ...settings,
    ...patch,
    lists: { ...settings.lists, ...Object.fromEntries(lists) },
    taskColours: { ...settings.taskColours, ...patch.taskColours },
    priorities: { ...settings.priorities, ...patch.priorities },
  });
}

export function addNewLists(settings, lists) {
  const known = Object.keys(settings.lists).length;
  const fresh = lists.filter(({ id }) => !settings.lists[id]);

  if (!fresh.length) return settings;

  const entries = fresh.map(({ id }, index) => [id, { colour: LIST_COLOURS[(known + index) % LIST_COLOURS.length], shown: true }]);

  return { ...settings, lists: { ...settings.lists, ...Object.fromEntries(entries) } };
}

export function colourFor(task, settings) {
  const own = settings.singleTaskColours && settings.taskColours[task.id];

  return own || settings.lists[task.list]?.colour;
}
