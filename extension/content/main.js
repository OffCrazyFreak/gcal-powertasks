import { isFurtherAccount, MONTH_VIEW, viewedDay } from "../shared/calendar-format.js";
import { buildCss } from "../shared/chip-css.js";
import { dayKey } from "../shared/dates.js";
import { diagnosticsText } from "../shared/diagnostics.js";
import { ask } from "../shared/messages.js";
import { retry } from "../shared/retry.js";
import { indexTasks, resolveChips, taskForChip } from "../shared/task-index.js";
import { warningFor } from "../shared/warning.js";
import { createDetailsPopup } from "./details-popup.js";
import { createMoveButton } from "./move-button.js";
import { keepEventEnd } from "./keep-end.js";
import { createNameScroll } from "./name-scroll.js";
import { createNameTooltip } from "./name-tooltip.js";
import { isPaintable, isScheduleChip, namedChips, readChips } from "./page-chips.js";
import { surfaceColour } from "../ui/surface.js";
import { addPageStyles, createStyle } from "./page-styles.js";
import { markPastEvents } from "./past-events.js";
import { MOVED_MARK, reflow } from "./reflow.js";
import { removeFromPage } from "./teardown.js";
import { createUnknownChips } from "./unknown-chips.js";
import { createWarningWatch } from "./warning-watch.js";

const REFRESH_EVERY = 5 * 60 * 1000;

const colours = createStyle("powertasks-colours");
const unknown = createUnknownChips({ onSettled: () => render(true) });
// Nothing slides while colours are off or the system asks for less motion.
const names = createNameScroll({
  readMode: () => (data?.settings.enabled && !matchMedia("(prefers-reduced-motion: reduce)").matches ? data.settings.scrollNames : "off"),
});
const tooltips = createNameTooltip({ isWanted: () => Boolean(chrome.runtime?.id && data?.settings.nameTooltip) });
const warnings = createWarningWatch({ readDiagnostics: () => status().diagnostics });
let data = null;
let byForm = new Map();
let byId = new Map();
let page = { chips: [], matched: new Map(), lost: [], fromTitles: 0, view: null, isSchedule: false };
let drawn = "";
let isPressed = false;

// Nothing is rearranged under a drag.
// A removed extension has put Calendar's places back, and must not move them again.
const rearrange = () => !chrome.runtime?.id || isPressed || reflow();

const refresh = () => ask("refresh").catch(() => {});

const updatePopup = createDetailsPopup({
  onPick: (taskId, colour) => ask("setTaskColour", { taskId, colour }).catch(() => {}),
  onPriority: (id, priority) => ask("setPriority", { id, priority }).catch(() => {}),
  onDeadline: (id, day) => ask("setDeadline", { id, day }),
  onClose: refresh,
});

const moveButton = createMoveButton({
  // A second account beside the first may not be the connected one.
  countLate: () => (data?.settings.enabled && data.settings.moveButton && !isFurtherAccount(location.pathname) ? ask("readLate") : Promise.resolve(0)),
  move: () => ask("moveNow"),
});

function render(isForced = false) {
  if (!data) return;

  // Events come and go without changing the tasks on the page, so this runs on every change.
  markPastEvents(data.settings);
  moveButton.draw();

  const chips = readChips();
  const { pathname } = location;
  const surface = surfaceColour();
  const signature = [pathname, dayKey(new Date()), surface, ...chips.map(({ key }) => key)].join(" ");

  updatePopup({ settings: data.settings, findTask: (key, id) => {
    if (id) return byId.get(id);

    const found = unknown.byTitle.get(key);
    const own = taskForChip(key, byForm);
    const task = own ?? byId.get(found?.id);

    // A borrowed copy stands for another day, so nothing of its own may be written through it.
    return task && !own && found.isCopy ? { ...task, isCopy: true } : task;
  } });
  // Calendar can redraw a task without changing what is on the page.
  names.update(namedChips(chips, page.matched));
  if (!isForced && signature === drawn) return rearrange();
  drawn = signature;

  const resolved = resolveChips(chips, { byForm, byId, byTitle: unknown.byTitle });
  // Tasks of another account must not be coloured by a title they happen to share.
  const isOtherAccount = isFurtherAccount(pathname) && resolved.matched.size === resolved.fromTitles;
  const { matched, unmatched, fromTitles } = isOtherAccount ? { ...resolved, matched: new Map(), fromTitles: 0 } : resolved;
  const today = dayKey(new Date());
  const view = viewedDay(pathname, today);
  const isSchedule = chips.some(isScheduleChip);
  const css = buildCss({ matched, settings: data.settings, today, surface, isSchedule });
  const lost = isOtherAccount ? [] : unknown.lostAmong(unmatched);

  if (colours.textContent !== css) colours.textContent = css;
  // After the styles, which decide what is hidden.
  rearrange();
  names.update(namedChips(chips, matched));
  page = { chips, matched, lost, fromTitles, view, isSchedule };
  if (data.isRead) unknown.add(unmatched);
  const found = chips.filter(({ key }) => matched.has(key));
  const isUnpainted = found.length > 0 && !found.some(isPaintable);

  // Calendar may still be drawing, so an unpainted page is looked at again on its next change.
  if (isUnpainted) drawn = "";
  const warning = warningFor({ ...data, lost: lost.length, isUnpainted, chipCount: chips.length, view: document.querySelector(MONTH_VIEW) ? null : view, today });

  warnings.update(data.settings.showWarnings ? warning : null);
}

function status() {
  return {
    coloured: data?.settings.enabled ? page.matched.size : 0,
    warning: warnings.current,
    diagnostics: diagnosticsText({
      ...page,
      matched: page.matched.size,
      version: chrome.runtime.getManifest().version,
      browser: navigator.userAgent,
      language: document.documentElement.lang,
      tasks: data?.tasks.length ?? 0,
      warning: warnings.current,
    }),
  };
}

function use(next) {
  data = next;
  byForm = indexTasks(next.tasks);
  byId = new Map(next.tasks.map((task) => [task.id, task]));
  tooltips.update();
  render(true);
  moveButton.update();
  unknown.rematch();
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  if (message.type === "pageData") use(message.data);
  if (message.type === "readStatus") reply(status());
});

async function start() {
  addPageStyles();
  keepEventEnd({ isWanted: () => Boolean(chrome.runtime?.id && data?.settings.keepEventEnd) });

  const first = await retry(() => ask("readPageData"), { isAlive: () => Boolean(chrome.runtime?.id) });

  if (!first) return;
  // A push that arrived while retrying is newer than nothing, so it stays.
  if (!data) use(first);

  let frame = 0;
  const observer = new MutationObserver(() => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      render();
    });
  });

  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["data-eventid"],
  });
  for (const [name, isDown] of [["pointerdown", true], ["pointerup", false], ["pointercancel", false], ["dragend", false]]) {
    document.addEventListener(name, () => {
      isPressed = isDown;
      if (!isDown) rearrange();
    }, true);
  }
  // A widened entry has more room for its name once it has finished moving.
  document.addEventListener("transitionend", (event) => event.target.hasAttribute?.(MOVED_MARK) && render());
  render(true);
  refresh();
  const refreshing = setInterval(() => document.visibilityState === "visible" && refresh(), REFRESH_EVERY);
  // An event ends without the page changing.
  let countedDay = dayKey(new Date());
  const ticking = setInterval(() => {
    if (!data) return;
    // A new day makes new tasks late without anything else changing.
    if (countedDay !== dayKey(new Date())) moveButton.update();
    countedDay = dayKey(new Date());
    markPastEvents(data.settings);
    rearrange();
  }, 60 * 1000);
  // Disabling, removing or updating the extension leaves this script running with nothing behind it.
  const watching = setInterval(() => {
    if (chrome.runtime?.id) return;

    clearInterval(watching);
    clearInterval(refreshing);
    clearInterval(ticking);
    observer.disconnect();
    warnings.stop();
    names.stop();
    tooltips.stop();
    removeFromPage();
  }, 2000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !chrome.runtime?.id) return;

    render(true);
    refresh();
  });
}

start();
