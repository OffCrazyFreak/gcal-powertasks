import { chipsAt, layout, travel } from "../layout.js";
import { add, at, fade, popIn, pulse, taskTail } from "../parts.js";
import { BY_PRIORITY, TASKS } from "../tasks.js";
import { EASE } from "../timeline.js";

const TURNS = [500, 1450, 2350];

// Rolls through `words` in a window, one at each turn.
function roll(timeline, holder, words, classes, distance) {
  words.forEach((word, index) => {
    const node = add(classes, word, holder);

    node.style.transform = at(0, distance);
    timeline.to(node, [{ transform: at(0, distance) }, { transform: at(0, 0) }], TURNS[index], 480);
    if (index < words.length - 1) timeline.to(node, [{ transform: at(0, 0) }, { transform: at(0, -distance) }], TURNS[index + 1], 480);
  });
}

function bigCount(timeline, { width, height }) {
  const size = Math.min(height * 0.52, width * 0.28);
  const [x, y] = [width * 0.65, height * 0.2];
  const holder = add("abs roller");

  Object.assign(holder.style, { width: `${size * 0.8}px`, height: `${size * 0.86}px`, transform: at(x, y), fontSize: `${size}px` });
  roll(timeline, holder, ["1", "2", "3"], "abs count", size);
  ["day late", "days late"].forEach((words, index) => {
    const node = add("abs unit", words);

    popIn(timeline, node, TURNS[index] + 60, x + 4, y + size * 0.84 + 20);
    if (index === 0) fade(timeline, node, TURNS[1], 1, 0, 80);
  });
}

export const deadlines = {
  name: "Deadlines",
  title: "A missed deadline counts the days",
  text: "Once a task is past its deadline, a red tag says by how much, wherever you move it.",
  build(timeline, box) {
    const { ranked, flagged, rowHeight } = layout(box);
    const chips = chipsAt(ranked, rowHeight, taskTail);
    const heading = add("abs roller");

    Object.assign(heading.style, { width: `${box.width}px`, height: "44px", transform: at(0, 8) });
    roll(timeline, heading, ["Today", "A day later", "Two days later"], "abs big", 44);
    if (!box.isPhone) bigCount(timeline, box);

    BY_PRIORITY.forEach((id, index) => {
      if (!box.isPhone) chips[id].style.fontSize = "16px";
      travel(timeline, chips[id], ranked[id], flagged[id], 60 + index * 30, rowHeight);
      if (!TASKS[id].lateDays) fade(timeline, chips[id], 700, 1, 0.5, 400);
    });

    for (const id of ["essay", "supplier"]) {
      const flag = chips[id].querySelector(".late");
      const first = TURNS.length - TASKS[id].lateDays;

      flag.style.opacity = 0;
      timeline.to(flag, [{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "scale(1)" }], TURNS[first] + 60, 460, EASE.spring);
      TURNS.slice(first + 1).forEach((turn) => pulse(timeline, flag, turn + 60, 1.28));
      // Counts on at every turn after the first.
      timeline.step(0, TURNS[2] + 200, (share) => {
        const passed = TURNS.filter((turn) => share * (TURNS[2] + 200) >= turn + 200).length;

        flag.lastChild.textContent = `${Math.max(1, passed - first)}d`;
      });
    }
  },
};
