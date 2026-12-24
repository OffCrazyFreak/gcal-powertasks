import { EVENT_CHIP, TITLE_BOX } from "../shared/calendar-format.js";

const WAIT = 600;
const HOLD = 1500;
const PIXELS_A_SECOND = 40;
// The fade at the box's right edge, which the end of a name has to slide past.
const FADE = 14;

const hiddenPart = (box) => (box.firstElementChild?.scrollWidth ?? 0) - box.clientWidth;

// Slides a name to its end and starts again, only when it does not fit.
function scroll(box) {
  const name = box.firstElementChild;
  const hidden = hiddenPart(box);

  if (hidden <= 1) return null;

  const distance = hidden + FADE;
  const travel = (distance / PIXELS_A_SECOND) * 1000;
  const duration = WAIT + travel + HOLD;
  const end = `translateX(-${distance}px)`;

  name.style.flex = "none";
  const animation = name.animate(
    [{ transform: "none" }, { transform: "none", offset: WAIT / duration }, { transform: end, offset: (WAIT + travel) / duration }, { transform: end }],
    { duration, iterations: Infinity },
  );

  return { animation, name, width: box.clientWidth, full: name.scrollWidth };
}

export function createNameScroll({ readMode }) {
  const running = new Map();
  const listeners = new AbortController();
  let chips = new Set();
  let lastMode = "";

  function end(box) {
    const { animation, name } = running.get(box) ?? {};

    animation?.cancel();
    name?.style.removeProperty("flex");
    running.delete(box);
  }

  const endAll = () => [...running.keys()].forEach(end);

  // A resized column or a renamed task needs a new distance.
  function isStale(box, { name, width, full }) {
    return !box.isConnected || name !== box.firstElementChild || width !== box.clientWidth || full !== name.scrollWidth;
  }

  function start(box) {
    if (running.has(box)) return;

    const scrolling = scroll(box);

    if (scrolling) running.set(box, scrolling);
  }

  // Pointing at a task starts it on hover, and holds it still when all of them move.
  function point(event, isOver) {
    const chip = event.target.closest?.(EVENT_CHIP);

    if (!chips.has(chip) || chip.contains(event.relatedTarget)) return;

    const box = chip.querySelector(TITLE_BOX);
    const mode = readMode();

    if (box && mode === "hover") isOver ? start(box) : end(box);
    if (box && mode === "always") running.get(box)?.animation[isOver ? "pause" : "play"]();
  }

  for (const [name, isOver] of [["pointerover", true], ["pointerout", false]]) {
    document.addEventListener(name, (event) => point(event, isOver), { capture: true, signal: listeners.signal });
  }

  return {
    update(found) {
      const mode = readMode();

      chips = new Set(found.map(({ element }) => element.closest(EVENT_CHIP) ?? element));
      if (mode !== lastMode) endAll();
      lastMode = mode;
      for (const [box, scrolling] of running) if (isStale(box, scrolling)) end(box);
      if (mode !== "always") return;

      for (const chip of chips) {
        const box = chip.querySelector(TITLE_BOX);

        if (box) start(box);
      }
    },
    stop() {
      listeners.abort();
      endAll();
    },
  };
}
