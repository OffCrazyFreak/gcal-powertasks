import { CHIP_KEY_ATTRIBUTE, EVENT_CHIP, STACKED_ENTRY } from "../shared/calendar-format.js";
import { packColumns, packRows } from "../shared/pack.js";

export const MOVED_MARK = "data-powertasks-moved";
const PROPERTIES = ["top", "left", "width"];
// Calendar's own values, kept to put back, and to notice when Calendar has redrawn an entry.
const own = new WeakMap();

function originalOf(node) {
  const kept = own.get(node);
  // Property by property: Calendar may change one and leave the value written here in another.
  const original = Object.fromEntries(PROPERTIES.map((name) =>
    [name, kept && node.style[name] === kept.written[name] ? kept.original[name] : node.style[name]]));
  const written = Object.fromEntries(PROPERTIES.map((name) => [name, node.style[name]]));

  own.set(node, { original, written });

  return original;
}

function place(node, changes) {
  const next = { ...originalOf(node), ...changes };
  const isMoved = PROPERTIES.some((name) => next[name] !== own.get(node).original[name]);

  if (PROPERTIES.every((name) => node.style[name] === next[name])) return;
  // The mark comes first, so the move is animated.
  if (isMoved) node.setAttribute(MOVED_MARK, "");
  for (const name of PROPERTIES) node.style[name] = next[name];
  own.get(node).written = Object.fromEntries(PROPERTIES.map((name) => [name, node.style[name]]));
}

function isHidden(node) {
  const marked = node.querySelector(`[${CHIP_KEY_ATTRIBUTE}]`);

  return getComputedStyle(node).display === "none" || Boolean(marked && getComputedStyle(marked).display === "none");
}

function reflowRows(container) {
  const isPlaced = ({ style }) => style.top.endsWith("em") && [style.left, style.width].every((value) => Number.isFinite(parseFloat(value)));
  const entries = [...container.children].filter((node) => node.matches(STACKED_ENTRY) && isPlaced(node));
  const hidden = new Set(entries.filter(isHidden));
  const shown = entries.filter((node) => !hidden.has(node)).map((node) => {
    const { top, left, width } = originalOf(node);

    return { node, row: parseFloat(top), start: parseFloat(left), end: parseFloat(left) + parseFloat(width) };
  });
  const rows = hidden.size ? packRows(shown) : shown.map(({ row }) => row);

  shown.forEach(({ node }, index) => place(node, hidden.size ? { top: `${rows[index]}em` } : {}));
}

// A block in a day column, placed by the clock rather than stacked in a row.
const isTimed = (node) => node.style.height.endsWith("px");

function reflowDay(cell) {
  const chips = [...cell.querySelectorAll(EVENT_CHIP)].filter(isTimed);
  const events = chips.map((node, id) => ({
    id, start: parseFloat(node.style.top), end: parseFloat(node.style.top) + parseFloat(node.style.height), isHidden: isHidden(node),
  }));
  const places = packColumns(events);

  chips.forEach((node, id) => {
    const found = places.get(id);

    place(node, found ? { left: `${found.left * 100}%`, width: `${found.width * 100}%` } : {});
  });
}

// Closes the gaps hidden tasks and events leave behind.
export function reflow() {
  const entries = [...document.querySelectorAll(STACKED_ENTRY)];

  for (const container of new Set(entries.map((node) => node.parentElement))) reflowRows(container);
  const timed = [...document.querySelectorAll(EVENT_CHIP)].filter(isTimed);

  for (const cell of new Set(timed.map((node) => node.closest('[role="gridcell"][data-datekey]')).filter(Boolean))) reflowDay(cell);
}

export function restoreLayout() {
  for (const node of document.querySelectorAll(`[${MOVED_MARK}]`)) {
    place(node, {});
    node.removeAttribute(MOVED_MARK);
  }
}
