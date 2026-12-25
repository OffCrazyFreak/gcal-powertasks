import { chipsAt, frame, layout } from "../layout.js";
import { add, at, fade, INK, LIGHT, popIn, signal, stage, taskTail } from "../parts.js";
import { BY_PRIORITY, TASKS } from "../tasks.js";
import { menuTop, PLACEHOLDER } from "../tasks-menu.js";
import { EASE } from "../timeline.js";

const WORD = "plan";
const letter = (index) => 1500 + index * 240;
// Search covers every list and day: open tasks by day, finished ones last.
const SEARCHED = [...BY_PRIORITY, "sprint", "bills"];
const foundBy = (letters) => SEARCHED.filter((id) => TASKS[id].title.toLowerCase().includes(WORD.slice(0, letters)));

function menuSpots({ width, height, isPhone }) {
  const menuWidth = Math.min(460, width);
  const left = (width - menuWidth) / 2;
  const top = isPhone ? 106 : 170;
  const step = Math.min(44, (height - top - 8) / BY_PRIORITY.length);

  return { menuWidth, left, top, step, row: (index) => ({ x: left + 8, y: top + index * step, width: menuWidth - 16 }) };
}

// A coloured task becomes a row of the menu: its colour draws back into a dot.
function turnIntoRow(timeline, node, id, start) {
  const { rank } = TASKS[id];
  const day = { sprint: "tomorrow", bills: "done" }[id] ?? "today";
  const end = add("tail row-end", `${rank === undefined ? "" : signal(rank)}<span>${day}</span>`, node);

  node.style.background = "none";
  // Where narrow screens leave out the circle, the name makes room for the dot.
  if (stage().classList.contains("tight")) timeline.to(node, [{ paddingLeft: "8px" }, { paddingLeft: "30px" }], start, 300, EASE.move);
  timeline.to(node.querySelector(".fill"), [{ clipPath: "circle(500px at 15px 50%)" }, { clipPath: "circle(6px at 15px 50%)" }], start, 340, EASE.move);
  timeline.to(node, [{ color: INK }, { color: LIGHT }], start + 120, 160, "linear");
  for (const part of node.querySelectorAll(":scope>.circle,:scope>.late,:scope>.level,:scope>.signal")) fade(timeline, part, start, 1, 0, 100);
  end.style.opacity = 0;
  fade(timeline, end, start + 260, 0, 1, 200);
}

// Every letter drops what no longer matches, and the rest closes up.
function filter(timeline, node, id, row, firstPlace) {
  let place = firstPlace;

  for (let letters = 1; letters <= WORD.length; letters += 1) {
    const start = letter(letters - 1) + 60;
    const next = foundBy(letters).indexOf(id);

    if (next < 0) return timeline.to(node, [{ opacity: 1 }, { opacity: 0 }], start, 120, "linear");
    if (next !== place) timeline.to(node, [{ transform: at(row(place).x, row(place).y) }, { transform: at(row(next).x, row(next).y) }], start + 40, 200, EASE.move);
    place = next;
  }
}

export const search = {
  name: "Search",
  title: "Today and search, in one place",
  text: "The toolbar menu shows late and due tasks. A few letters find the rest.",
  build(timeline, box) {
    const { flagged, rowHeight } = layout(box);
    const { menuWidth, left, top, step, row } = menuSpots(box);
    const last = letter(WORD.length - 1);
    const menu = add(`abs tasks-menu${box.isPhone ? " short" : ""}`, menuTop('<span class="open-panel">Side panel</span>'));
    const query = menu.querySelector(".menu-search span");
    const heading = add("abs menu-heading", "Today");
    const found = add("abs menu-heading", "2 tasks in all lists");
    const chips = chipsAt(flagged, rowHeight, taskTail);
    const height = step - 4;
    const rowFont = box.isPhone ? "14px" : "15px";

    Object.assign(menu.style, { width: `${menuWidth}px`, height: `${box.height - 2}px` });
    popIn(timeline, menu, 120, left, 0);
    popIn(timeline, heading, 240, left + 18, top - 26);
    fade(timeline, heading, letter(0), 1, 0, 120);
    popIn(timeline, found, letter(0) + 100, left + 18, top - 26, 240);
    timeline.step(letter(0), 240 * WORD.length, (share) => {
      query.style.color = share > 0 ? LIGHT : "";
      query.textContent = share > 0 ? WORD.slice(0, Math.min(WORD.length, Math.floor(share * WORD.length) + 1)) : PLACEHOLDER;
      found.textContent = `${foundBy(Math.max(1, Math.min(WORD.length, Math.floor(share * WORD.length) + 1))).length} tasks in all lists`;
    });

    BY_PRIORITY.forEach((id, index) => {
      const node = chips[id];

      if (!TASKS[id].lateDays) fade(timeline, node, 0, 0.5, 1, 240);
      timeline.to(node, [{ ...frame(flagged[id], rowHeight), fontSize: box.isPhone ? "13px" : "16px" }, { ...frame(row(index), height), fontSize: rowFont }], 120, 420, EASE.move);
      turnIntoRow(timeline, node, id, 120);
      filter(timeline, node, id, row, index);
    });

    for (const id of ["sprint", "bills"]) {
      const place = foundBy(1).indexOf(id);
      const node = chipsAt({ [id]: row(place) }, height)[id];

      node.classList.remove("done");
      node.style.fontSize = rowFont;
      turnIntoRow(timeline, node, id, 0);
      popIn(timeline, node, letter(0) + 100, row(place).x, row(place).y, 200);
      filter(timeline, node, id, row, place);
    }
    timeline.to(menu, [{ height: `${box.height - 2}px` }, { height: `${row(2).y + 8}px` }], last + 260, 420, EASE.move);
  },
};
