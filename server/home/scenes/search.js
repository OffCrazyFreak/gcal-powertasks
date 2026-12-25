import { chipsAt, frame, HEAD, layout } from "../layout.js";
import { add, at, fade, popIn, taskTail, type } from "../parts.js";
import { BY_PRIORITY, TASKS } from "../tasks.js";
import { EASE } from "../timeline.js";

const GLASS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
const WORD = "plan";
const letter = (index) => 950 + index * 190;

// The letter after which a task no longer matches.
const lostAt = (id) => [...WORD].findIndex((_, index) => !TASKS[id].title.toLowerCase().includes(WORD.slice(0, index + 1)));

function markMatch(timeline, node, start) {
  const title = node.querySelector(".title");
  const words = title.textContent;

  timeline.step(start, 1, (share) => { title.innerHTML = share === 1 ? words.replace(/plan/i, "<mark>$&</mark>") : words; });
}

export const search = {
  name: "Search",
  title: "Today and search, in one place",
  text: "The toolbar menu shows late and due tasks. A few letters find the rest.",
  build(timeline, box) {
    const { flagged, rowHeight } = layout(box);
    const inner = box.width - 28;
    const hitHeight = box.isPhone ? 58 : 84;
    const last = letter(WORD.length - 1);
    const panel = add("abs panel");
    const field = add("abs field", `${GLASS}<span></span><u></u>`);
    const chips = chipsAt(flagged, rowHeight, taskTail);
    const hit = (index) => ({ x: 14, y: HEAD + 44 + index * (hitHeight + 10), width: inner });
    const sizes = [{ fontSize: box.isPhone ? "14px" : "16px" }, { fontSize: box.isPhone ? "17px" : "22px" }];

    Object.assign(panel.style, { width: `${box.width}px`, height: `${box.height - 2}px`, opacity: 0 });
    timeline.to(panel, [{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "scale(1)" }], 40, 400);
    timeline.to(panel, [{ height: `${box.height - 2}px` }, { height: `${hit(2).y + 6}px` }], last + 200, 520, EASE.move);
    field.style.width = `${inner}px`;
    popIn(timeline, field, 160, 14, 14);
    type(timeline, field.querySelector("span"), WORD, letter(0), 190);

    BY_PRIORITY.forEach((id, index) => {
      const node = chips[id];
      const row = { ...flagged[id], x: 14, y: flagged[id].y + 2, width: inner };
      const lost = lostAt(id);

      if (!box.isPhone) node.style.fontSize = sizes[0].fontSize;
      if (!TASKS[id].lateDays) fade(timeline, node, 0, 0.5, 1, 260);
      timeline.to(node, [frame(flagged[id], rowHeight), frame(row, rowHeight)], 80, 440, EASE.move);
      if (lost >= 0) {
        timeline.to(node, [{ opacity: 1, transform: at(row.x, row.y) }, { opacity: 0, transform: at(row.x + 26, row.y) }], letter(lost) + 80 + index * 20, 240, EASE.in);
      } else {
        timeline.to(node, [frame(row, rowHeight), frame(hit(0), hitHeight)], last + 160, 520, EASE.move);
        timeline.to(node.querySelector(".title"), sizes, last + 160, 520, EASE.move);
        markMatch(timeline, node, last + 380);
      }
    });

    // Search covers every list and day, so Friday's task turns up as well.
    const { sprint } = chipsAt({ sprint: hit(1) }, hitHeight);

    popIn(timeline, sprint, last + 280, hit(1).x, hit(1).y);
    sprint.querySelector(".title").style.fontSize = sizes[1].fontSize;
    markMatch(timeline, sprint, last + 380);
    popIn(timeline, add("abs found", "2 tasks in all lists"), last + 420, 18, HEAD + 12);
  },
};
