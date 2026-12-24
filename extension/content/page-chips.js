import { canPaint, CHIP, CHIP_KEY_ATTRIBUTE, EVENT_CHIP, EVERY_EVENT, parseChipKey, SCHEDULE_ROW } from "../shared/calendar-format.js";

export function readChips() {
  const chips = new Map();

  for (const element of document.querySelectorAll(`[${CHIP_KEY_ATTRIBUTE}]`)) {
    const key = element.getAttribute(CHIP_KEY_ATTRIBUTE);
    const parsed = parseChipKey(key);

    if (parsed && element.matches(CHIP)) chips.set(key, { key, kind: parsed.kind, element });
  }

  return [...chips.values()];
}

// Some tasks are marked on an inner element, so the whole chip is what gets read.
const wholeChip = (element) => element.closest(EVENT_CHIP) ?? element;

// Names that may scroll: the tasks that were recognised, and every event.
export const namedChips = (chips, matched) => [
  ...chips.filter(({ key }) => matched.has(key)),
  ...[...document.querySelectorAll(EVERY_EVENT)].map((element) => ({ element })),
];

export const isScheduleChip = ({ element }) => Boolean(element.closest(SCHEDULE_ROW));

export const isPaintable = ({ element }) => canPaint(wholeChip(element));

export function chipText({ element }) {
  const chip = wholeChip(element);

  return [chip.getAttribute("aria-label"), chip.textContent].filter(Boolean).join("; ");
}
