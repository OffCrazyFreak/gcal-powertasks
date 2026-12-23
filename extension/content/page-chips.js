import { CHIP, CHIP_KEY_ATTRIBUTE, parseChipKey } from "../shared/calendar-format.js";

export function readChips() {
  const chips = new Map();

  for (const element of document.querySelectorAll(`[${CHIP_KEY_ATTRIBUTE}]`)) {
    const key = element.getAttribute(CHIP_KEY_ATTRIBUTE);
    const parsed = parseChipKey(key);

    if (parsed && element.matches(CHIP)) chips.set(key, { key, kind: parsed.kind, element });
  }

  return [...chips.values()];
}

export function chipText({ element }) {
  const chip = element.closest("[data-eventchip]") ?? element;

  return [chip.getAttribute("aria-label"), chip.textContent].filter(Boolean).join("; ");
}
