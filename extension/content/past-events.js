import { CHIP_KEY_ATTRIBUTE, dayFromKey, endMinutes, EVENT_CHIP, isBirthdayKey, isEventKey, isOver, PAST_MARK } from "../shared/calendar-format.js";
import { dayKey } from "../shared/dates.js";

const unique = (values) => [...new Set(values)];
const keysIn = (node) => unique([...node.querySelectorAll("[data-datekey]")].map((cell) => cell.getAttribute("data-datekey")));

// An all-day or month chip is placed by its left edge and width, as shares of the days in its row.
function lastDayOf(chip) {
  const row = chip.closest('[role="row"]');
  const inRow = row ? keysIn(row) : [];
  const keys = inRow.length ? inRow : keysIn(chip.closest('[role="main"]') ?? document.body).sort((a, b) => a - b);
  const share = 100 / keys.length;
  const left = Number.parseFloat(chip.style.left);
  const width = Number.parseFloat(chip.style.width);

  if (Number.isNaN(left) || Number.isNaN(width)) return null;

  return keys[Math.round(left / share) + Math.max(Math.round(width / share), 1) - 1] ?? null;
}

function whenOf(chip) {
  const cell = chip.closest("[data-datekey]");
  const top = Number.parseFloat(chip.style.top);
  const height = Number.parseFloat(chip.style.height);

  // A timed block in a day column says when it ends by where it ends.
  if (cell && chip.style.height.endsWith("px") && cell.clientHeight) {
    return { key: cell.getAttribute("data-datekey"), ends: ((top + height) / cell.clientHeight) * 24 * 60 };
  }

  return { key: cell?.getAttribute("data-datekey") ?? lastDayOf(chip), ends: endMinutes(chip.textContent) };
}

export function markPastEvents(settings) {
  if (!settings.hidePast || settings.reveal) return document.querySelectorAll(`[${PAST_MARK}]`).forEach((chip) => chip.removeAttribute(PAST_MARK));

  const date = new Date();
  const now = { today: dayKey(date), minutes: date.getHours() * 60 + date.getMinutes() };

  for (const chip of document.querySelectorAll(EVENT_CHIP)) {
    const own = chip.getAttribute(CHIP_KEY_ATTRIBUTE) ?? chip.querySelector(`[${CHIP_KEY_ATTRIBUTE}]`)?.getAttribute(CHIP_KEY_ATTRIBUTE);
    const isHideable = isEventKey(own) && !(settings.keepBirthdays && isBirthdayKey(own));
    const { key, ends } = isHideable ? whenOf(chip) : {};
    const isPast = Boolean(key) && isOver({ day: dayFromKey(key), ends }, now, settings);

    if (isPast !== chip.hasAttribute(PAST_MARK)) chip.toggleAttribute(PAST_MARK, isPast);
  }
}
