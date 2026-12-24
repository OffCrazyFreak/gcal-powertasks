import { EVENT_CHIP, nameIn } from "../shared/calendar-format.js";
import { strongestTextOn } from "../shared/colours.js";
import { element } from "../ui/dom.js";
import { surfaceColour } from "../ui/surface.js";

const DELAY = 300;
const GAP = 8;

// The full name of a task or event that does not fit in its box.
export function createNameTooltip({ isWanted }) {
  const listeners = new AbortController();
  let chip = null;
  let tip = null;
  let timer = 0;

  // The pointed entry is remembered, so a click does not bring the label straight back.
  function dismiss() {
    clearTimeout(timer);
    tip?.remove();
    tip = null;
  }

  function hide() {
    dismiss();
    chip = null;
  }

  function show(name) {
    if (!chip.isConnected || !isWanted()) return;

    const isDark = strongestTextOn(surfaceColour()) === "#ffffff";

    tip = element("div", { class: `powertasks-tip ${isDark ? "light" : "dark"}`, role: "tooltip", text: name.textContent });
    document.body.append(tip);

    const anchor = chip.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const middle = anchor.left + anchor.width / 2;
    const left = Math.min(Math.max(middle - width / 2, GAP), innerWidth - width - GAP);
    const isBelow = anchor.top - height - GAP < 0;

    tip.classList.toggle("below", isBelow);
    tip.style.left = `${left}px`;
    tip.style.top = `${isBelow ? anchor.bottom + GAP : anchor.top - height - GAP}px`;
    tip.style.setProperty("--arrow", `${Math.min(Math.max(middle - left, GAP), width - GAP)}px`);
  }

  function point(event) {
    const next = event.target.closest?.(EVENT_CHIP);

    if (next === chip || event.buttons) return;
    hide();

    const name = next && nameIn(next);
    // A name that is mid-slide has a negative indent, which shortens its scroll width.
    const isCut = name?.clientWidth > 0 && name.scrollWidth - parseFloat(getComputedStyle(name).textIndent) > name.clientWidth + 1;

    if (!isCut || !isWanted()) return;
    chip = next;
    timer = setTimeout(show, DELAY, name);
  }

  const options = { capture: true, signal: listeners.signal };

  document.addEventListener("pointerover", point, options);
  for (const name of ["pointerdown", "keydown", "wheel"]) document.addEventListener(name, dismiss, options);
  document.documentElement.addEventListener("pointerleave", hide, { signal: listeners.signal });

  return {
    // A switch turned off while the label shows takes it away.
    update() {
      if (!isWanted()) dismiss();
    },
    stop() {
      listeners.abort();
      hide();
    },
  };
}
