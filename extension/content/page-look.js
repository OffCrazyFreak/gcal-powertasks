import { toHex } from "../shared/colours.js";

// The colour behind the calendar, which tells light and dark themes apart.
export function surfaceColour() {
  for (const element of [document.body, document.documentElement]) {
    if (!element) continue;

    const [red, green, blue, alpha = 1] = getComputedStyle(element).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];

    if (blue !== undefined && alpha > 0) return toHex([red, green, blue]);
  }

  return "#ffffff";
}
