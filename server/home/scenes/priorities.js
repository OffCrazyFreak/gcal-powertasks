import { chipsAt, layout, travel } from "../layout.js";
import { add, fade, popIn, signal } from "../parts.js";
import { BY_PRIORITY, BY_TIME, LEVELS, TASKS } from "../tasks.js";
import { EASE } from "../timeline.js";

function raiseBars(timeline, tag, rank, start) {
  [...tag.children].slice(0, rank + 1).forEach((bar, index) => {
    timeline.to(bar, [{ backgroundColor: "#d5d8dc", transform: "scaleY(.2)" }, { backgroundColor: LEVELS[rank][1], transform: "scaleY(1)" }], start + index * 90, 320, EASE.spring);
  });
}

export const priorities = {
  name: "Priorities",
  title: "Four levels of priority",
  text: "Set one when you open a task. Today's list puts urgent ones first.",
  build(timeline, box) {
    const { moved, rows, ranked, chipHeight, rowHeight } = layout(box);
    const heading = add("abs big", "Today");
    const start = Object.fromEntries(BY_TIME.map((id) => [id, moved[id]]));
    const chips = chipsAt(start, chipHeight, (id) => ({ tail: `<span class="tail"><span class="level">${LEVELS[TASKS[id].rank][0]}</span>${signal()}</span>` }));

    popIn(timeline, heading, 320, 0, 12);
    BY_TIME.forEach((id, index) => {
      travel(timeline, chips[id], moved[id], rows[id], 40 + index * 35, chipHeight, rowHeight);
      if (!box.isPhone) timeline.to(chips[id], [{ fontSize: "14px" }, { fontSize: "16px" }], 40, 460, EASE.move);
    });
    BY_PRIORITY.forEach((id, index) => {
      const [level, tag] = [".level", ".signal"].map((part) => chips[id].querySelector(part));
      const when = 700 + index * 100;

      level.style.opacity = tag.style.opacity = 0;
      timeline.to(tag, [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1)" }], when, 300);
      raiseBars(timeline, tag, TASKS[id].rank, when + 100);
      fade(timeline, level, when + 180, 0, 1, 200);

      const goesUp = ranked[id].y < rows[id].y;
      const start = 1950 + index * 90;
      const end = travel(timeline, chips[id], rows[id], ranked[id], start, rowHeight, rowHeight, goesUp ? 24 : 0);

      // Rows on their way down step back, so two names never fight for one place.
      if (goesUp) chips[id].style.zIndex = 1;
      else if (ranked[id].y > rows[id].y) timeline.to(chips[id], [{ opacity: 1 }, { opacity: 0.25, offset: 0.25 }, { opacity: 0.25, offset: 0.7 }, { opacity: 1 }], start - 60, end - start + 60, "linear");
    });
  },
};
