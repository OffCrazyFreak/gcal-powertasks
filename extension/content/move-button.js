import { BANNER, BANNER_HEADING } from "../shared/calendar-format.js";
import { element } from "../ui/dom.js";

const ID = "powertasks-move";

// "Move 4 to today" beside Calendar's own date heading, only while something is late.
export function createMoveButton({ countLate, move }) {
  let count = 0;
  let failure = "";
  let isMoving = false;
  let asked = 0;

  function draw() {
    const shown = document.getElementById(ID);
    const heading = [...(document.querySelector(BANNER)?.querySelectorAll(BANNER_HEADING) ?? [])].at(-1);

    if (!(count || isMoving) || !heading) return shown?.remove();

    const text = isMoving ? "Moving…" : failure || `Move ${count} to today`;

    if (shown) {
      if (shown.textContent !== text) shown.textContent = text;
      return;
    }
    heading.after(element("button", { type: "button", id: ID, text, onclick: press }));
  }

  async function press(event) {
    if (!event.isTrusted || isMoving) return;
    isMoving = true;
    // A count asked for before the press is out of date.
    asked += 1;
    draw();
    try {
      await move();
      // Nor may one asked during the move bring the button back.
      asked += 1;
      count = 0;
      failure = "";
    } catch {
      failure = "Not moved, see PowerTasks";
    }
    isMoving = false;
    draw();
  }

  async function update() {
    asked += 1;

    const mine = asked;
    const next = await countLate().catch(() => 0);

    // A newer question has been asked since.
    if (mine !== asked) return;
    count = next;
    failure = "";
    draw();
  }

  return { draw, update };
}
