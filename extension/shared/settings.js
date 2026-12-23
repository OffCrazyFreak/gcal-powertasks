import { isColour, PALETTE } from "./colours.js";

export const STYLES = ["solid", "faded", "outline"];

const FLAGS = ["enabled", "fadeFinished", "deadlineWarning", "singleTaskColours", "showFirstDay", "autoMove"];
const INITIAL_COLOURS = {
  "To Do": "#4285f4",
  Faks: "#616161",
  Work: "#7cb342",
  Hobbies: "#7986cb",
  BEST: "#f4511e",
};

export const DEFAULTS = {
  enabled: true,
  style: "solid",
  fadeFinished: true,
  deadlineWarning: true,
  singleTaskColours: true,
  showFirstDay: true,
  autoMove: false,
  maxAge: 30,
  lists: {},
  taskColours: {},
};

export function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isMaxAge(value) {
  return Number.isInteger(value) && value >= 1 && value <= 365;
}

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
    style: STYLES.includes(source.style) ? source.style : DEFAULTS.style,
    maxAge: isMaxAge(source.maxAge) ? source.maxAge : DEFAULTS.maxAge,
    // Lists move by default, so only an opt-out is kept.
    lists: pickValid(source.lists, isList, ({ colour, shown, move }) => ({ colour, shown, ...(move === false && { move }) })),
    taskColours: pickValid(source.taskColours, isColour, (colour) => colour),
  };
}

export function applyPatch(settings, patch) {
  const lists = Object.entries(patch.lists ?? {}).map(([id, change]) => [id, { ...settings.lists[id], ...change }]);

  return normaliseSettings({
    ...settings,
    ...patch,
    lists: { ...settings.lists, ...Object.fromEntries(lists) },
    taskColours: { ...settings.taskColours, ...patch.taskColours },
  });
}

export function addNewLists(settings, lists) {
  const known = Object.keys(settings.lists).length;
  const fresh = lists.filter(({ id }) => !settings.lists[id]);

  if (!fresh.length) return settings;

  const entries = fresh.map(({ id, title }, index) => {
    const spare = PALETTE[((known + index) * 5) % PALETTE.length].colour;
    const colour = Object.hasOwn(INITIAL_COLOURS, title) ? INITIAL_COLOURS[title] : spare;

    return [id, { colour, shown: true }];
  });

  return { ...settings, lists: { ...settings.lists, ...Object.fromEntries(entries) } };
}

export function colourFor(task, settings) {
  const own = settings.singleTaskColours && settings.taskColours[task.id];

  return own || settings.lists[task.list]?.colour;
}
