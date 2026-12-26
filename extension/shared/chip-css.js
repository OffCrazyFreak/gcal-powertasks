import { chipSelector, EVENT_ONLY, FILL, LINE, parseChipKey, TITLE_CONTENT, TITLE_BOX } from "./calendar-format.js";
import { dimTextOn, mix, strongestTextOn, textOn } from "./colours.js";
import { daysBetween, sinceLabel } from "./dates.js";
import { PRIORITIES, priorityMarkUrl } from "./priority.js";
import { colourFor } from "./settings.js";

// The reds of Calendar's own "Due:" entry, and its target icon.
const LATE = { light: "#b3261e", dark: "#8c1d18" };
const TARGET = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='white' stroke-width='1.6'%3E%3Ccircle cx='8' cy='8' r='6.6'/%3E%3Ccircle cx='8' cy='8' r='3.2'/%3E%3C/svg%3E\")";

function chipLook({ colour, done, faded, struck, style, surface }) {
  // Calendar crosses finished names out by itself, on an inner span, so both choices are stated on both.
  const decoration = done ? `text-decoration:${struck ? "line-through" : "none"}!important;` : "";
  // A faded name is dimmed here, so Calendar must not dim it a second time.
  const inner = done ? `& span{${decoration}${faded ? "opacity:1!important" : ""}}` : "";

  if (faded) {
    const background = mix(colour, surface, 0.16);

    return { background, text: dimTextOn(background), line: mix(colour, surface, 0.5), extra: decoration + inner };
  }
  if (style === "solid") return { background: colour, text: textOn(colour), line: colour, extra: decoration + inner };

  const background = style === "faded" ? mix(colour, surface, 0.38) : surface;
  const extra = decoration + (style === "outline" ? `--powertasks-outline:inset 0 0 0 2px ${colour};box-shadow:var(--powertasks-outline)!important;` : "") + inner;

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

const lateRed = (surface) => (strongestTextOn(surface) === "#ffffff" ? LATE.dark : LATE.light);

// The task keeps its list colour; a red tag says how many days its deadline is past.
function lateRule(selector, { days, look, surface, isSchedule }) {
  const red = lateRed(surface);

  if (isSchedule) return `${selector}{&${FILL},& ${FILL},&${LINE},& ${LINE}{outline:2px solid ${red}!important;outline-offset:2px}}`;
  // Around the whole entry, never half inside it.
  if (look === "outline") return `${selector}{outline:2px solid ${red}!important;border-radius:8px}`;
  if (look === "text") return `${selector}{&${FILL}::after,& ${FILL}::after{content:"${days}d late" var(--powertasks-start,"");margin-left:auto;flex:none;padding:0 6px;font-size:11px;white-space:nowrap}}`;

  return `${selector}{&${FILL}::after,& ${FILL}::after{content:"${days}d" var(--powertasks-start,"");margin-left:auto;flex:none;height:14px;line-height:14px;`
    + `padding:0 5px 0 18px;border-radius:6px;font-size:11px;white-space:nowrap;opacity:1;color:#fff;background:${TARGET} 5px center/10px no-repeat ${red}}}`;
}

// Inset shadows follow Calendar's corners. Keep the optional task outline behind the stripe.
function roundedEdge(colour, separator = "") {
  return `box-shadow:inset 4px 0 0 ${colour}${separator},var(--powertasks-outline,inset 0 0 transparent)!important;padding-left:10px!important;`;
}

// Calendar's own "Due:" entry stays red, with the list colour down its left edge.
function dueRule(selector, colour) {
  return `${selector}{&[role="button"],& [role="button"]{${roundedEdge(colour)}}}`;
}

function sinceRule(selector, label, besideLate) {
  if (besideLate) {
    // Timed blocks have no title box, so append the day to the badge itself.
    return `${selector}{&${TITLE_BOX}::after,& ${TITLE_BOX}::after{content:"${label}";flex:none;padding:0 6px;font-size:11px;white-space:nowrap}`
      + `&:not(:has(${TITLE_CONTENT})):not([role="button"]:has(> span > span)){--powertasks-start:"  ${label}"}}`;
  }
  // Calendar puts the fill on the chip itself or inside it, so both are matched.
  return `${selector}{&${FILL}::after,& ${FILL}::after{content:"${label}";margin-left:auto;padding:0 6px;font-size:11px;white-space:nowrap}}`;
}

// A picture behind the chip, as the tags for late and moved tasks already use ::after.
function priorityRule(selector, priority, mark) {
  const look = mark === "edge"
    // A white line keeps the stripe apart from a list of the same colour, and it takes no room from the name.
    ? roundedEdge(PRIORITIES[priority].colour, ",inset 5px 0 0 #fff")
    : `background-image:${priorityMarkUrl(priority)}!important;background-repeat:no-repeat!important;background-position:right 2px center!important;padding-right:24px!important;`;

  return `${selector}{&${FILL},& ${FILL}{${look}box-sizing:border-box!important}}`;
}

function groupKeys(matched, settings, today) {
  const hidden = [];
  const late = new Map();
  const due = new Map();
  const coloured = new Map();
  const moved = new Map();
  const besideLate = new Map();
  const ranked = new Map();

  for (const [key, task] of matched) {
    const colour = colourFor(task, settings);

    const isHidden = settings.lists[task.list]?.shown === false || (settings.hideDone && task.done);

    if (isHidden && !settings.reveal) {
      hidden.push(key);
      continue;
    }
    const overdue = settings.deadlineWarning && !task.done && task.deadline && task.deadline < today;
    const isDue = parseChipKey(key)?.kind === "deadline";
    if (isDue) {
      if (colour && settings.dueEdge) due.set(colour, [...(due.get(colour) ?? []), key]);
    } else if (overdue) {
      const days = daysBetween(task.deadline, today);

      late.set(days, [...(late.get(days) ?? []), key]);
    }
    // A priority belongs to one occurrence, so a borrowed copy shows none.
    const priority = settings.priorityMark !== "off" && !task.isCopy && !isDue && settings.priorities[task.id];

    // Calendar's own "Due:" entry keeps its stripe instead.
    if (priority) ranked.set(priority, [...(ranked.get(priority) ?? []), key]);
    // Bars sit where the tag would, so only one of them shows unless asked for.
    if (task.since && !(priority && settings.priorityMark === "bars" && !settings.tagBesidePriority)) {
      const tags = !isDue && overdue && settings.lateStyle !== "outline" ? besideLate : moved;
      tags.set(task.since, [...(tags.get(task.since) ?? []), key]);
    }
    if (!colour) continue;

    const done = Boolean(task.done);
    const faded = done && settings.fadeFinished;
    const group = `${colour} ${done} ${faded}`;

    if (!coloured.has(group)) coloured.set(group, { colour, done, faded, keys: [] });
    coloured.get(group).keys.push(key);
  }

  return { hidden, late: [...late], due: [...due], moved: [...moved], besideLate: [...besideLate], ranked: [...ranked], coloured: [...coloured.values()] };
}

// A name that does not fit fades out, in a box that reaches to whatever follows it.
function titleRule(selector) {
  return `${selector}{& ${TITLE_BOX}{flex:1 1 0!important;min-width:0!important;`
    + `& > span:last-child{flex:1 1 0!important;min-width:0!important;overflow:hidden!important;white-space:nowrap;text-overflow:clip!important;`
    + `mask-image:linear-gradient(90deg,transparent,#000 var(--powertasks-fade,0px),#000 calc(100% - 14px),transparent)}}}`;
}

// `matched` maps the chip ids on the page to their tasks, so the rules stay small with thousands of tasks.
export function buildCss({ matched, settings, today, surface, isSchedule = false }) {
  if (!settings.enabled) return "";

  const { hidden, late, due, moved, besideLate, ranked, coloured } = groupKeys(matched, settings, today);
  const rules = coloured.map(({ colour, done, faded, keys }) => {
    const options = { colour, done, faded, struck: settings.strikeFinished, style: settings.style, surface };

    return isSchedule ? scheduleRule(chipSelector(keys), options) : chipRule(chipSelector(keys), chipLook(options));
  });

  if (!isSchedule && matched.size) rules.push(titleRule(chipSelector([...matched.keys()])));
  if (!isSchedule) rules.push(titleRule(EVENT_ONLY));
  if (!isSchedule) rules.push(...moved.map(([day, keys]) => sinceRule(chipSelector(keys), sinceLabel(day, today, "↩"))));
  if (!isSchedule) rules.push(...besideLate.map(([day, keys]) => sinceRule(chipSelector(keys), sinceLabel(day, today, "↩"), true)));
  rules.push(...late.map(([days, keys]) => lateRule(chipSelector(keys), { days, look: settings.lateStyle, surface, isSchedule })));
  if (!isSchedule) rules.push(...ranked.map(([priority, keys]) => priorityRule(chipSelector(keys), priority, settings.priorityMark)));
  if (!isSchedule) rules.push(...due.map(([colour, keys]) => dueRule(chipSelector(keys), colour)));
  if (hidden.length) rules.push(`${chipSelector(hidden)}{display:none!important}`);

  return rules.join("\n");
}
