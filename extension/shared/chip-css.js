import { chipSelector, FILL, LINE } from "./calendar-format.js";
import { dimTextOn, mix, strongestTextOn, textOn } from "./colours.js";
import { sinceLabel } from "./dates.js";
import { colourFor } from "./settings.js";

// The reds of Calendar's own "Due:" entry, with its target icon.
const LATE = { light: "#b3261e", dark: "#8c1d18" };
const TARGET = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='white' stroke-width='1.6'%3E%3Ccircle cx='8' cy='8' r='6.6'/%3E%3Ccircle cx='8' cy='8' r='3.2'/%3E%3C/svg%3E\")";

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

// A passed deadline reads like Calendar's "Due:" entry, with the list colour down the left edge.
function lateRule(selector, { colour, surface, isSchedule }) {
  const red = strongestTextOn(surface) === "#ffffff" ? LATE.dark : LATE.light;

  if (isSchedule) return `${selector}{&${FILL},& ${FILL}{outline:2px solid ${red}!important;outline-offset:2px}}`;

  const edge = colour ? `box-shadow:inset 4px 0 0 ${colour}!important;` : "box-shadow:none!important;";

  // The tick button shows the target until it is pointed at, so it still ticks the task off.
  // A task drawn as a dot keeps its list colour, as there is no fill to carry an edge.
  return `${selector}{&${FILL},& ${FILL}{background-color:${red}!important;color:#fff!important;${edge}& *{color:#fff!important}& svg{fill:#fff!important}`
    + `& button:not(:hover):not(:focus-visible){background:${TARGET} center/14px no-repeat!important;& svg{visibility:hidden}}}}`;
}

function sinceRule(selector, label) {
  // Calendar puts the fill on the chip itself or inside it, so both are matched.
  return `${selector}{&${FILL}::after,& ${FILL}::after{content:"${label}";margin-left:auto;padding:0 6px;opacity:.75;font-size:11px;white-space:nowrap}}`;
}

function groupKeys(matched, settings, today) {
  const hidden = [];
  const late = new Map();
  const coloured = new Map();
  const moved = new Map();

  for (const [key, task] of matched) {
    const colour = colourFor(task, settings);

    if (settings.lists[task.list]?.shown === false || (settings.hideDone && task.done)) {
      hidden.push(key);
      continue;
    }
    if (settings.deadlineWarning && !task.done && task.deadline && task.deadline < today) {
      late.set(colour, [...(late.get(colour) ?? []), key]);
    }
    if (task.since) moved.set(task.since, [...(moved.get(task.since) ?? []), key]);
    if (!colour) continue;

    const faded = task.done && settings.fadeFinished;
    const group = `${colour} ${faded}`;

    if (!coloured.has(group)) coloured.set(group, { colour, faded, keys: [] });
    coloured.get(group).keys.push(key);
  }

  return { hidden, late: [...late], moved: [...moved], coloured: [...coloured.values()] };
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
  rules.push(...late.map(([colour, keys]) => lateRule(chipSelector(keys), { colour, surface, isSchedule })));
  if (hidden.length) rules.push(`${chipSelector(hidden)}{display:none!important}`);

  return rules.join("\n");
}
