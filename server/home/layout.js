import { add, at, chip, stage } from "./parts.js";
import { BY_PRIORITY, BY_TIME, DAYS, TASKS } from "./tasks.js";
import { EASE } from "./timeline.js";

export const HEAD = 68;
const LOOK_ORDER = ["essay", "water", "bills", "draft", "groceries", "room", "photos"];

const byId = (ids, spot) => Object.fromEntries(ids.map((id, index) => [id, spot(id, index)]));

// Three days fit a phone, so Monday's tasks sit on Tuesday there.
function weekSpots({ width, height, isPhone }) {
  const [dayCount, today] = isPhone ? [3, 2] : [5, 3];
  const column = width / dayCount;
  const step = (height - HEAD - 74) / 7;
  const shift = (day) => (isPhone ? Math.max(0, day - 1) : day);
  const spot = (day, row) => ({ x: day * column + 4, y: HEAD + 8 + row * step, width: column - 8 });
  const ids = Object.keys(TASKS).filter((id) => TASKS[id].day !== undefined && !(isPhone && (TASKS[id].day === 4 || id === "bills")));
  const week = byId(ids, (id) => spot(shift(TASKS[id].day), TASKS[id].row));
  // A moved task keeps its time, so it slides straight across. Finished ones stay.
  const moved = byId(ids, (id) => (TASKS[id].isDone || TASKS[id].day > 3 ? week[id] : spot(today, TASKS[id].row)));

  return { dayCount, today, column, week, moved, chipHeight: Math.min(isPhone ? 30 : 40, step - 6) };
}

function rowSpots({ width, height, isPhone }) {
  const gap = isPhone ? 6 : 9;
  const rowHeight = Math.min(isPhone ? 36 : 48, (height - HEAD - 16) / 7 - gap);
  const line = (index, share = 1) => ({ x: 0, y: HEAD + 10 + index * (rowHeight + gap), width: width * share });

  return {
    rowHeight,
    rows: byId(BY_TIME, (id, index) => line(index)),
    // A staircase: the more urgent, the wider.
    ranked: byId(BY_PRIORITY, (id, index) => line(index, 1 - (3 - TASKS[id].rank) * (isPhone ? 0.06 : 0.13))),
    flagged: byId(BY_PRIORITY, (id, index) => line(index, isPhone ? 1 : 0.56)),
  };
}

// The tasks of the last scene, with and without the finished ones.
function lookSpots({ width, height, isPhone }) {
  const top = isPhone ? 100 : 12;
  const gap = isPhone ? 5 : 10;
  const lookHeight = Math.min(58, (height - top) / LOOK_ORDER.length - gap);
  const [x, share] = isPhone ? [0, 1] : [width * 0.47, 0.53];
  const line = (id, index) => ({ x, y: top + index * (lookHeight + gap), width: width * share });

  return { lookHeight, looks: byId(LOOK_ORDER, line), openLooks: byId(LOOK_ORDER.filter((id) => !TASKS[id].isDone), line) };
}

export function layout(box) {
  const spots = { ...weekSpots(box), ...rowSpots(box), ...lookSpots(box) };

  stage().classList.toggle("tight", spots.column < 132);

  return spots;
}

// Even gaps between names of different lengths.
export function spread(nodes, from, width) {
  const taken = nodes.reduce((sum, node) => sum + node.offsetWidth, 0);
  const gap = Math.min(90, (width - taken) / (nodes.length - 1));
  let x = from + (width - taken - gap * (nodes.length - 1)) / 2;

  return nodes.map((node) => {
    const here = x;

    x += node.offsetWidth + gap;

    return here;
  });
}

export const frame = (spot, height) => ({ transform: at(spot.x, spot.y), width: `${spot.width}px`, height: `${height}px` });

export function chipsAt(spots, height, options = () => ({})) {
  return byId(Object.keys(spots), (id) => {
    const node = chip(id, options(id));

    Object.assign(node.style, frame(spots[id], height));

    return node;
  });
}

// Longer ways take a little longer. `swing` carries it out to the side on the way. Returns when it arrives.
export function travel(timeline, node, from, to, start, fromHeight, toHeight = fromHeight, swing = 0) {
  const duration = Math.min(900, 420 + Math.hypot(to.x - from.x, to.y - from.y) * 0.8);
  const middle = { x: (from.x + to.x) / 2 + swing, y: (from.y + to.y) / 2, width: (from.width + to.width) / 2 };
  const ends = [frame(from, fromHeight), frame(to, toHeight)];

  if (!swing) timeline.to(node, ends, start, duration, EASE.move);
  else timeline.to(node, [{ ...ends[0], easing: "cubic-bezier(.5,0,.8,.6)" }, { ...frame(middle, (fromHeight + toHeight) / 2), easing: "cubic-bezier(.2,.4,.3,1)" }, ends[1]], start, duration, "linear");

  return start + duration;
}

export function weekGrid({ height }, { dayCount, today, column }) {
  const grid = add("abs");

  for (let day = 0; day < dayCount; day += 1) {
    const [name, date] = DAYS[day + 3 - today];
    const line = add("abs column", "", grid);
    const head = add(`abs day${day === today ? " today" : ""}`, `${name}<b>${date}</b>`, grid);

    Object.assign(line.style, { width: `${column}px`, height: `${height - HEAD}px`, transform: at(day * column, HEAD) });
    Object.assign(head.style, { width: `${column}px`, transform: at(day * column, 0) });
  }

  return grid;
}
