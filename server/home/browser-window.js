import { add, at } from "./parts.js";

const line = (width) => `<p class="line" style="width:${width}%"></p>`;

const PAGES = {
  lake: { tab: "Lake walks", body: `<h3>Lakeside days</h3>${line(96)}${line(88)}<p class="words"><span class="picked"><i></i>Book the campsite</span></p>${line(92)}${line(70)}<p class="photo lake"></p>` },
  soup: { tab: "Soup", body: `<h3>Lentil soup</h3>${line(70)}${line(82)}<p class="words">Soak overnight.</p>${line(90)}${line(64)}<p class="photo soup"></p>` },
};

// The window takes the left side while a task lands in the calendar, and the whole stage beside the side panel.
export function windowSpots({ width, height, isPhone }) {
  return {
    half: isPhone ? { x: 0, y: 0, width, height: height * 0.55 } : { x: 0, y: 0, width: width * 0.6, height: height - 8 },
    whole: { x: 0, y: 0, width, height: height - 8 },
  };
}

export function browserWindow(spot) {
  const tabs = Object.values(PAGES).map(({ tab }) => `<span>${tab}</span>`).join("");
  const node = add("abs window", `<div class="window-tabs">${tabs}</div>${Object.values(PAGES).map(({ body }) => `<div class="site">${body}</div>`).join("")}`);
  const [lake, soup] = node.querySelectorAll(".site");

  Object.assign(node.style, { width: `${spot.width}px`, height: `${spot.height}px`, transform: at(spot.x, spot.y) });
  soup.style.opacity = 0;

  return { node, lake, soup, tabs: [...node.querySelectorAll(".window-tabs span")] };
}
