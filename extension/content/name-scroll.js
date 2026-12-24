import { TITLE_BOX } from "../shared/calendar-format.js";

const WAIT = 600;
const HOLD = 1500;
const PIXELS_A_SECOND = 40;

const lessMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Slides a name to its end and starts again, only when it does not fit.
function scroll(box) {
  const name = box.firstElementChild;
  const hidden = name ? name.scrollWidth - box.clientWidth : 0;

  if (hidden <= 1 || lessMotion()) return null;

  const travel = (hidden / PIXELS_A_SECOND) * 1000;
  const duration = WAIT + travel + HOLD;
  const end = `translateX(-${hidden}px)`;

  name.style.flex = "none";

  return name.animate(
    [{ transform: "none" }, { transform: "none", offset: WAIT / duration }, { transform: end, offset: (WAIT + travel) / duration }, { transform: end }],
    { duration, iterations: Infinity },
  );
}

export function createNameScroll({ readMode }) {
  const running = new Map();

  function start(box) {
    if (running.has(box)) return;

    const animation = scroll(box);

    if (animation) running.set(box, animation);
  }

  function end(box) {
    running.get(box)?.cancel();
    running.delete(box);
    box.firstElementChild?.style.removeProperty("flex");
  }

  const boxOf = (node) => node.closest?.('[role="button"]')?.parentElement?.querySelector(TITLE_BOX);

  // Pointing at an entry starts it on hover, and holds it still when all of them move.
  function point(event, isOver) {
    const box = boxOf(event.target);

    if (!box || box.parentElement.contains(event.relatedTarget)) return;
    if (readMode() === "hover") isOver ? start(box) : end(box);
    if (readMode() === "always") running.get(box)?.[isOver ? "pause" : "play"]();
  }

  document.addEventListener("pointerover", (event) => point(event, true), true);
  document.addEventListener("pointerout", (event) => point(event, false), true);

  return {
    update(chips) {
      for (const box of running.keys()) if (!box.isConnected || readMode() === "off") end(box);
      if (readMode() !== "always") return;

      for (const { element } of chips) {
        const box = element.querySelector(TITLE_BOX);

        if (box) start(box);
      }
    },
    stop: () => [...running.keys()].forEach(end),
  };
}
