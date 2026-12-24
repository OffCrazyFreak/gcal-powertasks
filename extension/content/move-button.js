import { BANNER, BANNER_HEADING } from "../shared/calendar-format.js";
import { element } from "../ui/dom.js";

const ID = "powertasks-move";

// "Move 4 to today" beside Calendar's own date heading, only while something is late.
export function createMoveButton({ countLate, move }) {
  let count = 0;
  let state = "";

  function draw() {
    const shown = document.getElementById(ID);
    const heading = [...(document.querySelector(BANNER)?.querySelectorAll(BANNER_HEADING) ?? [])].at(-1);

    if (!count || !heading) return shown?.remove();

    const text = state || `Move ${count} to today`;

    if (shown) {
      if (shown.textContent !== text) shown.textContent = text;
      return;
    }
    heading.after(element("button", { type: "button", id: ID, text, onclick: press }));
  }

  async function press() {
    if (state) return;
    state = "Moving…";
    draw();
    try {
      await move();
      count = 0;
      state = "";
    } catch (error) {
      state = "Not moved, see PowerTasks";
    }
    draw();
  }

  async function update() {
    count = await countLate().catch(() => 0);
    state = "";
    draw();
  }

  return { draw, update };
}
