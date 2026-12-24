import { CUT_MARK, cutTextsIn, EVENT_CHIP } from "../shared/calendar-format.js";

const WAIT = 1100;
const HOLD = 2000;
const EXTRA_TRAVEL = 250;
const FADE_IN = 200;
const PIXELS_A_SECOND = 40;
// The fade at the box's right edge, which the end of a name has to slide past.
const FADE = 14;

// Slides the text of a name to its end and starts again, only when it does not fit.
function scroll(name) {
  const hidden = name.scrollWidth - name.clientWidth;

  if (hidden <= 1) return null;

  const distance = hidden + FADE;
  const travel = (distance / PIXELS_A_SECOND) * 1000 + EXTRA_TRAVEL;
  const duration = WAIT + travel + HOLD;
  // The left edge fades only once the name has started to move past it.
  const still = { textIndent: "0px", "--powertasks-fade": "0px" };
  const end = { textIndent: `-${distance}px`, "--powertasks-fade": `${FADE}px` };
  const animation = name.animate(
    [still, { ...still, offset: WAIT / duration }, { ...end, offset: (WAIT + travel) / duration }, end],
    { duration, iterations: Infinity },
  );

  // Marked, so that it gets the fade.
  name.setAttribute(CUT_MARK, "");

  // Sliding changes the scroll width, so the text and the box are what tell a change.
  return { animation, width: name.clientWidth, text: name.textContent };
}

export function createNameScroll({ readMode }) {
  const running = new Map();
  const listeners = new AbortController();
  let chips = new Set();
  let lastMode = "";

  function end(name) {
    running.get(name)?.animation.cancel();
    name.removeAttribute(CUT_MARK);
    running.delete(name);
  }

  const endAll = () => [...running.keys()].forEach(end);

  // A resized column or a renamed task needs a new distance.
  function isStale(name, { width, text }) {
    return !name.isConnected || width !== name.clientWidth || text !== name.textContent;
  }

  function start(name) {
    if (running.has(name)) return;

    const scrolling = scroll(name);

    if (scrolling) running.set(name, scrolling);
  }

  // Pointing at a task starts it on hover, and holds it still when all of them move.
  function point(event, isOver) {
    const chip = event.target.closest?.(EVENT_CHIP);

    if (!chips.has(chip) || chip.contains(event.relatedTarget)) return;

    const mode = readMode();

    // A text already sliding reads as cut too, so leaving the entry finds it again.
    for (const name of cutTextsIn(chip)) {
      if (mode === "hover") isOver ? start(name) : end(name);
      if (mode === "always") running.get(name)?.animation[isOver ? "pause" : "play"]();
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
      for (const [name, scrolling] of running) if (isStale(name, scrolling)) end(name);
      if (mode !== "always") return;

      for (const chip of chips) cutTextsIn(chip).forEach(start);
    },
    stop() {
      listeners.abort();
      endAll();
    },
  };
}
