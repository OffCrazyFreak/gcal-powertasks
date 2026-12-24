import { EVENT_CHIP, TITLE_BOX } from "../shared/calendar-format.js";

const WAIT = 1100;
const HOLD = 2000;
const EXTRA_TRAVEL = 250;
const FADE_IN = 200;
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
  const travel = (distance / PIXELS_A_SECOND) * 1000 + EXTRA_TRAVEL;
  const duration = WAIT + travel + HOLD;
  const end = `translateX(-${distance}px)`;

  name.style.flex = "none";
  const animation = name.animate(
    [{ transform: "none" }, { transform: "none", offset: WAIT / duration }, { transform: end, offset: (WAIT + travel) / duration }, { transform: end }],
    { duration, iterations: Infinity },
  );
  // The left edge fades only once the name has started to move past it.
  const faded = { "--powertasks-fade": `${FADE}px` };
  const clear = { "--powertasks-fade": "0px" };
  const fade = box.animate(
    [clear, { ...clear, offset: WAIT / duration }, { ...faded, offset: (WAIT + FADE_IN) / duration }, faded],
    { duration, iterations: Infinity },
  );

  return { animation, fade, name, width: box.clientWidth, full: name.scrollWidth };
}

export function createNameScroll({ readMode }) {
  const running = new Map();
  const listeners = new AbortController();
  let chips = new Set();
  let lastMode = "";

  function end(box) {
    const { animation, fade, name } = running.get(box) ?? {};

    animation?.cancel();
    fade?.cancel();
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
    if (box && mode === "always") {
      const { animation, fade } = running.get(box) ?? {};

      for (const moving of [animation, fade]) moving?.[isOver ? "pause" : "play"]();
    }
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
