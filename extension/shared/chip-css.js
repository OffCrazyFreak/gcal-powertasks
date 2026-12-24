import { chipSelector, FILL, LINE } from "./calendar-format.js";
import { dimTextOn, mix, strongestTextOn, textOn } from "./colours.js";
import { sinceLabel } from "./dates.js";
import { colourFor } from "./settings.js";

const WARNING = { light: "#d93025", dark: "#f28b82" };

function chipLook({ colour, faded, style, surface }) {
  if (faded) {
    const background = mix(colour, surface, 0.16);

    return { background, text: dimTextOn(background), line: mix(colour, surface, 0.5), extra: "text-decoration:line-through!important;" };
  }
  if (style === "solid") return { background: colour, text: textOn(colour), line: colour, extra: "" };

  const background = style === "faded" ? mix(colour, surface, 0.38) : surface;
  const extra = style === "outline" ? `box-shadow:inset 0 0 0 2px ${colour}!important;` : "";

  return { background, text: strongestTextOn(background), line: colour, extra };
}

function chipRule(selector, look) {
  return `${selector}{&${LINE},& ${LINE}{border-color:${look.line}!important}`
    + `&${FILL},& ${FILL}{background-color:${look.background}!important;color:${look.text}!important;${look.extra}`
    + `& *{color:${look.text}!important}& svg{fill:${look.text}!important}}}`;
}

// Schedule rows have no fill, only a small dot, so their text keeps Calendar's colour.
function scheduleRule(selector, { colour, faded, surface }) {
  const dot = faded ? mix(colour, surface, 0.45) : colour;

  return `${selector}{${faded ? "opacity:.6!important;" : ""}&${LINE},& ${LINE}{border-color:${dot}!important}`
    + `&${FILL},& ${FILL}{background-color:${dot}!important}}`;
}

function warningRule(selector, surface) {
  const isDark = strongestTextOn(surface) === "#ffffff";
  const ring = isDark ? WARNING.dark : WARNING.light;

  // The second ring keeps the warning visible on red and orange lists.
  return `${selector}{&${FILL},& ${FILL}{box-shadow:inset 0 0 0 2px ${ring},inset 0 0 0 3px ${surface}!important}}`;
}

function sinceRule(selector, label) {
  // Calendar puts the fill on the chip itself or inside it, so both are matched.
  return `${selector}{&${FILL}::after,& ${FILL}::after{content:"${label}";margin-left:auto;padding:0 6px;opacity:.75;font-size:11px;white-space:nowrap}}`;
}

function groupKeys(matched, settings, today) {
  const hidden = [];
  const late = [];
  const coloured = new Map();
  const moved = new Map();

  for (const [key, task] of matched) {
    const colour = colourFor(task, settings);

    if (settings.lists[task.list]?.shown === false) {
      hidden.push(key);
      continue;
    }
    if (settings.deadlineWarning && !task.done && task.deadline && task.deadline < today) late.push(key);
    if (task.since) moved.set(task.since, [...(moved.get(task.since) ?? []), key]);
    if (!colour) continue;

    const faded = task.done && settings.fadeFinished;
    const group = `${colour} ${faded}`;

    if (!coloured.has(group)) coloured.set(group, { colour, faded, keys: [] });
    coloured.get(group).keys.push(key);
  }

  return { hidden, late, moved: [...moved], coloured: [...coloured.values()] };
}

// `matched` maps the chip ids on the page to their tasks, so the rules stay small with thousands of tasks.
export function buildCss({ matched, settings, today, surface, isSchedule = false }) {
  if (!settings.enabled) return "";

  const { hidden, late, moved, coloured } = groupKeys(matched, settings, today);
  const rules = coloured.map(({ colour, faded, keys }) => {
    const options = { colour, faded, style: settings.style, surface };

    return isSchedule ? scheduleRule(chipSelector(keys), options) : chipRule(chipSelector(keys), chipLook(options));
  });

  if (!isSchedule) rules.push(...moved.map(([day, keys]) => sinceRule(chipSelector(keys), sinceLabel(day, today))));
  if (late.length) rules.push(warningRule(chipSelector(late), surface));
  if (hidden.length) rules.push(`${chipSelector(hidden)}{display:none!important}`);

  return rules.join("\n");
}
