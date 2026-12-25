import { chipsAt, layout, travel } from "../layout.js";
import { add, at, fade, pointer, popIn, spotOf } from "../parts.js";
import { TASKS } from "../tasks.js";
import { EASE } from "../timeline.js";

const STYLES = ["Solid", "Faded", "Outline"];
const [FADED, OUTLINE, HIDE] = [1050, 1800, 2600];
const INK = "#0b0f18";
const LIGHT = "#eef3ff";

function controls({ width, isPhone }) {
  const node = add(`abs looks${isPhone ? " flat" : ""}`, `<h4>Task style</h4><div class="choice"><i></i>${STYLES.map((style) => `<span>${style}</span>`).join("")}</div>
<div class="switch-row"><span>Hide finished tasks</span><div class="switch"><i></i></div></div>`);

  node.style.width = `${isPhone ? width : width * 0.41}px`;

  return node;
}

// The mixes of extension/shared/chip-css.js: 38 % of the colour when faded, a 2 px ring when outlined.
function restyle(timeline, node) {
  const [fill, ring] = [node.querySelector(".fill"), add("ring", "", node)];

  ring.style.opacity = 0;
  timeline.to(fill, [{ opacity: 1 }, { opacity: 0.38 }], FADED + 60, 260, "linear");
  timeline.to(node, [{ color: INK }, { color: LIGHT }], FADED + 60, 260, "linear");
  timeline.to(fill, [{ opacity: 0.38 }, { opacity: 0 }], OUTLINE + 60, 260, "linear");
  fade(timeline, ring, OUTLINE + 60, 0, 1, 260);
}

export const taskLooks = {
  name: "Task looks",
  title: "Choose how tasks look",
  text: "Solid, faded or outlined. Finished ones can fade, or hide.",
  build(timeline, box) {
    const { looks, openLooks, lookHeight } = layout(box);
    const card = controls(box);
    const [slider, ...styles] = card.querySelector(".choice").children;
    const toggle = card.querySelector(".switch");
    const spots = [...styles, toggle].map(spotOf);
    const middle = ({ x, y, width, height }) => [x + width * 0.55, y + height * 0.6];
    const slide = (index) => ({ transform: at(styles[index].offsetLeft - styles[0].offsetLeft, 0) });

    slider.style.width = `${styles[0].offsetWidth}px`;
    popIn(timeline, card, 80, 0, box.isPhone ? 0 : 12);
    timeline.to(slider, [slide(0), slide(1)], FADED, 260, EASE.move);
    timeline.to(slider, [slide(1), slide(2)], OUTLINE, 260, EASE.move);
    timeline.to(toggle, [{ backgroundColor: "#4a5878" }, { backgroundColor: "#7fb0ff" }], HIDE, 200, "linear");
    timeline.to(toggle.firstChild, [{ transform: at(0, 0) }, { transform: at(18, 0) }], HIDE, 240, EASE.move);

    const drop = box.isPhone ? 0 : 12;

    pointer(timeline, [[FADED, ...middle(spots[1])], [OUTLINE, ...middle(spots[2])], [HIDE, ...middle(spots[3])]].map(([time, x, y]) => [time, x, y + drop]));

    Object.entries(chipsAt(looks, lookHeight)).forEach(([id, node], index) => {
      const { x, y } = looks[id];

      node.classList.add("bare");
      if (!box.isPhone) node.style.fontSize = "16px";
      popIn(timeline, node, 140 + index * 45, x, y, 360);
      if (TASKS[id].isDone) return timeline.to(node, [{ opacity: 1, transform: at(x, y) }, { opacity: 0, transform: at(x, y, " scale(.94)") }], HIDE + 80, 220, EASE.in);
      restyle(timeline, node);
      travel(timeline, node, looks[id], openLooks[id], HIDE + 200, lookHeight);
    });
  },
};
