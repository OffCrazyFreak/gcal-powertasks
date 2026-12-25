import { browserWindow, windowSpots } from "../browser-window.js";
import { frame } from "../layout.js";
import { add, at, fade, pointer, popIn, spotOf } from "../parts.js";
import { MENU_TOP, menuRow } from "../tasks-menu.js";
import { EASE } from "../timeline.js";

const ROWS = ["essay", "groceries", "draft", "supplier", "water", "campsite"];
const [OPEN, SWITCH] = [550, 2100];

export const sidePanel = {
  name: "Side panel",
  title: "Your tasks beside any website",
  text: "Open the side panel from the toolbar menu. It stays while you browse.",
  build(timeline, box) {
    const { half, whole } = windowSpots(box);
    const { node: page, lake, soup, tabs } = browserWindow(whole);
    const width = box.isPhone ? box.width * 0.52 : Math.min(300, box.width * 0.42);
    const panel = add(`tasks-menu side${box.isPhone ? " short" : ""}`, `${MENU_TOP}<p class="menu-heading">Today</p><ul>${ROWS.map((id) => menuRow(id)).join("")}</ul>`, page);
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
