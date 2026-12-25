import { browserWindow, windowSpots } from "../browser-window.js";
import { chipsAt, frame } from "../layout.js";
import { add, at, fade, pointer, popIn, press, spotOf } from "../parts.js";
import { EASE } from "../timeline.js";

const FORM = `<h4><i></i>New task</h4><label>Title<b>Book the campsite</b></label>
<div><label>List<b>Home</b></label><label>Date<b>Today</b></label></div><em>Add task</em>`;
const [RIGHT_CLICK, PICK, SUBMIT] = [900, 1500, 3000];

// Today's column in short: beside the page, or under it on a phone.
function todaySpots({ width, height, isPhone }, page) {
  const [x, y, wide] = isPhone ? [0, page.height + 40, width] : [width * 0.66, 84, width * 0.34];
  const chipHeight = isPhone ? 32 : 44;
  const row = (index) => ({ x, y: y + index * (chipHeight + 8), width: wide });

  return { chipHeight, x, wide, headTop: isPhone ? page.height + 12 : 4, spots: { essay: row(0), groceries: row(1), campsite: row(2) }, room: height };
}

export const addByRightClick = {
  name: "Right-click",
  title: "Add a task from any page",
  text: "Select text, right-click and choose Add to Google Tasks. The words become the title.",
  build(timeline, box) {
    const { half } = windowSpots(box);
    const today = todaySpots(box, half);
    const { node: page } = browserWindow(half);
    const picked = page.querySelector(".picked");
    const words = spotOf(picked);
    const head = add(`abs ${box.isPhone ? "big small" : "day today"}`, box.isPhone ? "Today" : "Thu<b>24</b>");
    const chips = chipsAt(today.spots, today.chipHeight);
    const menu = add("abs menu", "<span>Copy</span><span>Print</span><span class=\"chosen\"><i></i>Add to Google Tasks</span>");
    const form = add("abs form", FORM);
    const [menuX, menuY] = [words.x + words.width * 0.6, Math.min(words.y + 14, (box.isPhone ? box.height : half.height) - menu.offsetHeight - 4)];
    const [formX, formY] = [Math.max(8, half.width * 0.5 - form.offsetWidth / 2), Math.max(8, half.height * 0.52 - form.offsetHeight / 2)];
    const button = form.querySelector("em");

    popIn(timeline, page, 160, half.x, half.y, 380);
    if (!box.isPhone) head.style.width = `${today.wide}px`;
    popIn(timeline, head, 260, today.x, today.headTop);
    ["essay", "groceries"].forEach((id, index) => popIn(timeline, chips[id], 320 + index * 60, today.spots[id].x, today.spots[id].y));

    picked.firstChild.style.transform = "scaleX(0)";
    timeline.to(picked.firstChild, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], 480, 340, EASE.move);
    popIn(timeline, menu, RIGHT_CLICK + 40, menuX, menuY, 180);
    timeline.to(menu.querySelector("i"), [{ opacity: 0 }, { opacity: 1 }], PICK - 260, 80, "linear");
    fade(timeline, menu, PICK + 80, 1, 0, 120);
    popIn(timeline, form, PICK + 140, formX, formY, 320);
    press(timeline, button, SUBMIT);
    pointer(timeline, [
      [RIGHT_CLICK, menuX - 2, menuY - 2],
      [PICK, menuX + 70, menuY + menu.offsetHeight - 22],
      [SUBMIT, formX + button.offsetLeft + button.offsetWidth * 0.6, formY + button.offsetTop + 18],
    ]);

    // The form folds into the task it made, which drops into today.
    const from = { x: formX, y: formY + 30, width: form.offsetWidth };
    const to = today.spots.campsite;

    timeline.to(form, [{ opacity: 1, transform: at(formX, formY) }, { opacity: 0, transform: at(formX, formY, " scale(.9)") }], SUBMIT + 140, 180, EASE.in);
    chips.campsite.style.opacity = 0;
    chips.campsite.style.zIndex = 25;
    fade(timeline, chips.campsite, SUBMIT + 160, 0, 1, 120);
    timeline.to(chips.campsite, [frame(from, today.chipHeight), frame(to, today.chipHeight)], SUBMIT + 200, 640, EASE.move);
  },
};
