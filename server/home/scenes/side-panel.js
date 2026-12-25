import { browserWindow, windowSpots } from "../browser-window.js";
import { frame } from "../layout.js";
import { add, at, fade, pointer, popIn, spotOf } from "../parts.js";
import { BY_PRIORITY } from "../tasks.js";
import { menuRow, menuTop } from "../tasks-menu.js";
import { EASE } from "../timeline.js";

const ROWS = [...BY_PRIORITY, "campsite"];
const [OPEN, SWITCH] = [550, 2100];

export const sidePanel = {
  name: "Side panel",
  title: "Your tasks beside any website",
  text: "Open the side panel from the toolbar menu. It stays while you browse.",
  build(timeline, box) {
    const { half, whole } = windowSpots(box);
    const { node: page, lake, soup, tabs } = browserWindow(whole);
    const width = box.isPhone ? box.width * 0.52 : Math.min(320, box.width * 0.46);
    // The whole list in roomy rows, or as much of it as compact rows can show.
    const room = whole.height - 36;
    const isShort = room < 170 + ROWS.length * 38;
    const rows = isShort ? ROWS.slice(0, Math.floor((room - 112) / 32)) : ROWS;
    const panel = add(`tasks-menu side${isShort ? " short" : ""}`, `${menuTop()}<p class="menu-heading">Today</p><ul>${rows.map(menuRow).join("")}</ul>`, page);
    const tab = spotOf(tabs[1]);

    timeline.to(page, [frame(half, half.height), frame(whole, whole.height)], 0, 520, EASE.move);

    // The page gives way, as it does in a real browser, instead of being covered.
    panel.style.width = `${width}px`;
    panel.style.transform = at(width, 0);
    timeline.to(panel, [{ transform: at(width, 0) }, { transform: at(0, 0) }], OPEN, 520, EASE.move);
    for (const site of [lake, soup]) timeline.to(site, [{ right: "0px" }, { right: `${width}px` }], OPEN, 520, EASE.move);
    panel.querySelectorAll("li").forEach((row, index) => popIn(timeline, row, OPEN + 260 + index * 60, 0, 0, 300));

    pointer(timeline, [[SWITCH, tab.x + tab.width * 0.6, tab.y + tab.height * 0.6]]);
    fade(timeline, lake, SWITCH + 60, 1, 0, 160);
    fade(timeline, soup, SWITCH + 220, 0, 1, 240);
    tabs.forEach((node, index) => {
      node.style.opacity = index === 0 ? 1 : 0.55;
      timeline.to(node, [{ opacity: index === 0 ? 1 : 0.55 }, { opacity: index === 0 ? 0.55 : 1 }], SWITCH + 60, 160, "linear");
    });
  },
};
