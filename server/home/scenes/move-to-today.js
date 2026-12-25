import { chipsAt, layout, travel, weekGrid } from "../layout.js";
import { add, at, fade, pointer, popIn, press, pulse } from "../parts.js";
import { UNFINISHED } from "../tasks.js";

export const moveToToday = {
  name: "Move to today",
  title: "Unfinished tasks move to today",
  text: "One press in Calendar or in the toolbar menu, and Undo if you need it. Repeating tasks move too.",
  build(timeline, box) {
    const spots = layout(box);
    const glow = add("abs glow");
    const grid = weekGrid(box, spots);
    const chips = chipsAt(spots.week, spots.chipHeight);
    const offer = add("abs pill lone", `<em>Move ${UNFINISHED.length} to today</em>`);
    const [x, y, click] = [(box.width - offer.offsetWidth) / 2, box.height - 64, 1500];
    let end = 0;

    Object.assign(glow.style, { width: `${spots.column - 2}px`, height: `${box.height - 4}px`, transform: at(spots.today * spots.column + 1, 0), opacity: 0 });
    popIn(timeline, offer, 300, x, y);
    fade(timeline, glow, 800, 0, 1, 400);
    pointer(timeline, [[click, x + offer.offsetWidth - 70, y + 28]]);
    press(timeline, offer.querySelector("em"), click);

    UNFINISHED.forEach((id, index) => {
      chips[id].style.zIndex = 10;
      end = travel(timeline, chips[id], spots.week[id], spots.moved[id], click + 160 + index * 120, spots.chipHeight);
    });
    pulse(timeline, grid.querySelector(".today b"), click + 750, 1.16);

    // The toolbar menu is where Undo waits (extension/pages/move-notes.js).
    const done = add("abs moved", `<b>PowerTasks</b><span>Moved ${UNFINISHED.length} tasks to today at 09:41</span><em>Undo</em>`);

    fade(timeline, offer, click + 450);
    popIn(timeline, done, end - 100, (box.width - done.offsetWidth) / 2, box.height - 70);
  },
};
