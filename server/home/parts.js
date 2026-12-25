import { LEVELS, TASKS } from "./tasks.js";
import { EASE } from "./timeline.js";

const CURSOR = '<svg viewBox="0 0 24 24"><path d="M4 2l15 11.5-6.6.8L16 22l-3.2 1.4-3.6-7.6L4 20.4z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const TARGET = '<svg viewBox="0 0 12 12" fill="none" stroke="#fff" stroke-width="1.5"><circle cx="6" cy="6" r="4.8"/><circle cx="6" cy="6" r="1.5" fill="#fff"/></svg>';

export const stage = () => document.getElementById("stage");
export const at = (x, y, extra = "") => `translate(${x}px,${y}px)${extra}`;

export function add(classes, html = "", parent = stage()) {
  const node = document.createElement("div");

  node.className = classes;
  node.innerHTML = html;
  parent.append(node);

  return node;
}

// `rank` fills the bars at once; without it a scene fills them.
export function signal(rank = -1) {
  const bars = [3, 6, 9, 12].map((height, index) => `<b style="height:${height}px${index <= rank ? `;background:${LEVELS[rank][1]}` : ""}"></b>`);

  return `<span class="signal">${bars.join("")}</span>`;
}

// What a row in a list shows after its name.
export function taskTail(id) {
  const { rank, lateDays } = TASKS[id];
  const flag = lateDays ? `<span class="late">${TARGET}<span>${lateDays}d</span></span>` : "";

  return { tail: `${flag}<span class="level">${LEVELS[rank][0]}</span>${signal(rank)}` };
}

export function chip(id, { isPlain = false, tail = "" } = {}) {
  const { title, list, isDone } = TASKS[id];
  const node = add(`chip${isDone ? " done" : ""}`, `<span class="fill"></span><span class="circle"></span><span class="title">${title}</span>${tail}`);

  node.style.setProperty("--colour", `var(--${list})`);
  if (isPlain) node.querySelector(".fill").style.clipPath = "circle(0px at 15px 50%)";

  return node;
}

export function recolour(timeline, node, start, duration) {
  timeline.to(node.querySelector(".fill"), [{ clipPath: "circle(0px at 15px 50%)" }, { clipPath: "circle(420px at 15px 50%)" }], start, duration, "cubic-bezier(.5,0,.6,1)");
}

export function popIn(timeline, node, start, x, y, duration = 420) {
  node.style.opacity = 0;
  timeline.to(node, [{ opacity: 0, transform: at(x, y + 8, " scale(.94)") }, { opacity: 1, transform: at(x, y) }], start, duration);
}

export function fade(timeline, node, start, from = 1, to = 0, duration = 240) {
  timeline.to(node, [{ opacity: from }, { opacity: to }], start, duration, "linear");
}

export function press(timeline, node, start) {
  timeline.to(node, [{ transform: "scale(1)" }, { transform: "scale(.93)" }, { transform: "scale(1)" }], start - 30, 240, "ease-out");
}

export function pulse(timeline, node, start, size = 1.2) {
  timeline.to(node, [{ transform: "scale(1)" }, { transform: `scale(${size})` }, { transform: "scale(1)" }], start, 400, "ease-in-out");
}

// Each click is [time, x, y]. The pointer comes in from the lower right and leaves after the last one.
export function pointer(timeline, clicks) {
  const node = add("cursor", CURSOR);
  let [x, y] = [clicks[0][1] + 90, clicks[0][2] + 100];

  node.style.opacity = 0;
  fade(timeline, node, clicks[0][0] - 640, 0, 1, 180);
  for (const [time, nextX, nextY] of clicks) {
    timeline.to(node, [{ transform: at(x, y) }, { transform: at(nextX, nextY) }], time - 640, 580, EASE.move);
    timeline.to(node, [{ transform: at(nextX, nextY) }, { transform: at(nextX, nextY, " scale(.82)") }, { transform: at(nextX, nextY) }], time - 40, 200, "ease-out");
    [x, y] = [nextX, nextY];
  }
  fade(timeline, node, clicks.at(-1)[0] + 380);
}

// Where a node sits on the stage, before anything has moved.
export function spotOf(node) {
  const [inner, outer] = [node, stage()].map((one) => one.getBoundingClientRect());

  return { x: inner.x - outer.x, y: inner.y - outer.y, width: inner.width, height: inner.height };
}

// Types `word` letter by letter.
export function type(timeline, node, word, start, pace) {
  timeline.step(start, pace * word.length, (share) => { node.textContent = word.slice(0, share > 0 ? Math.min(word.length, Math.floor(share * word.length) + 1) : 0); });
}
