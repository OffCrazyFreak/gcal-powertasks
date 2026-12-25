import { frame, layout, chipsAt, spread, travel, weekGrid } from "../layout.js";
import { add, at, fade, popIn, recolour } from "../parts.js";
import { LISTS, TASKS } from "../tasks.js";
import { EASE } from "../timeline.js";

// Round again: the tasks fly back from the last scene to their days and lose their colour on the way.
function flyBack(timeline, spots, chips) {
  Object.entries(chips).forEach(([id, node], index) => {
    const from = spots.openLooks[id];
    const fill = node.querySelector(".fill");

    node.style.opacity = 0;
    fade(timeline, node, from ? 60 : 300 + index * 30, 0, TASKS[id].isDone ? 0.42 : 1, 200);
    if (!from) return;
    Object.assign(node.style, frame(from, spots.lookHeight));
    travel(timeline, node, from, spots.week[id], 140 + index * 30, spots.lookHeight, spots.chipHeight);
    fill.style.clipPath = "circle(420px at 15px 50%)";
    timeline.to(fill, [{ clipPath: "circle(420px at 15px 50%)" }, { clipPath: "circle(0px at 15px 50%)" }], 520 + index * 30, 360, "ease-in");
  });
}

export const listColours = {
  name: "List colours",
  title: "Every list gets its own colour",
  text: "Work, studies, home and hobbies, told apart at a glance.",
  build(timeline, box, isFlowing) {
    const spots = layout(box);
    const grid = weekGrid(box, spots);
    const chips = chipsAt(spots.week, spots.chipHeight, () => ({ isPlain: true }));
    const keys = Object.keys(LISTS);
    const names = keys.map((key) => add("abs key", `<i><s></s></i>${LISTS[key]}`));
    const places = spread(names, 4, box.width - 8);
    const start = isFlowing ? 850 : 300;
    const y = box.height - 44;

    if (isFlowing) {
      fade(timeline, grid, 160, 0, 1, 400);
      grid.style.opacity = 0;
      flyBack(timeline, spots, chips);
    }

    keys.forEach((key, index) => {
      const dot = names[index].querySelector("s");
      const when = start + 550 + index * 500;
      const x = places[index];
      const own = Object.keys(chips).filter((id) => TASKS[id].list === key);

      names[index].style.setProperty("--colour", `var(--${key})`);
      dot.style.transform = "scale(0)";
      popIn(timeline, names[index], start + index * 60, x, y);
      timeline.to(dot, [{ transform: "scale(0)" }, { transform: "scale(1)" }], when, 320);
      timeline.to(names[index], [{ transform: at(x, y) }, { transform: at(x, y - 6) }, { transform: at(x, y) }], when, 420, EASE.move);
      own.forEach((id, turn) => recolour(timeline, chips[id], when + 120 + turn * 80, 540));
    });
  },
};
