import { createNameScroll } from "../../content/name-scroll.js";
import { buildCss } from "../../shared/chip-css.js";
import { element } from "../../ui/dom.js";
import { surfaceColour } from "../../ui/surface.js";

const FALLBACK = ["#4285f4", "#7cb342", "#f4511e"];
const SVG = "http://www.w3.org/2000/svg";
const RING = { cx: 8, cy: 8, r: 6.5, fill: "none", stroke: "currentColor", "stroke-width": 1.6 };

function shape(name, attributes) {
  const node = document.createElementNS(SVG, name);

  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);

  return node;
}

// A tick circle, or a target when it has a dot in the middle.
export function icon({ isTarget = false } = {}) {
  const svg = shape("svg", { viewBox: "0 0 16 16" });

  svg.append(shape("circle", RING), ...(isTarget ? [shape("circle", { cx: 8, cy: 8, r: 2.5, fill: "currentColor" })] : []));

  return svg;
}

export function sampleColours({ settings, lists }) {
  return FALLBACK.map((colour, index) => settings.lists[lists[index]?.id]?.colour ?? colour);
}

// Built the way Calendar builds a task, so the same rules paint it as on the real page.
export function chip({ key, title, colour = "#039be5", isGone = false, note = "" }) {
  const tick = element("span", { class: "tick", "aria-hidden": "true" }, icon());
  const fill = element("div", { class: "sample", role: "button", style: `background-color:${colour}` },
    tick, element("span", { class: "name" }, element("span", { text: title })), note && element("em", { text: note }));

  return element("div", { class: isGone ? "slot gone" : "slot" }, element("div", { "data-eventchip": "", "data-eventid": key }, fill));
}

// `tasks` are [{ key, title, task, own }]; each is painted by the same rules as on Calendar.
// `scope` keeps one example's rules off the others.
export function preview(overview, tasks, { scope, dayLabel = "", extra = [] }) {
  const { settings } = overview;
  const colours = sampleColours(overview);
  const lists = Object.fromEntries(colours.map((colour, index) => [`sample-${index}`, { colour, shown: true }]));
  const matched = new Map(tasks.map(({ key, task }, index) => [key, { id: key, list: `sample-${index % colours.length}`, ...task }]));
  const css = buildCss({
    matched, today: "2026-06-10", surface: surfaceColour(),
    settings: { ...settings, lists, priorities: Object.fromEntries(tasks.filter(({ priority }) => priority).map(({ key, priority }) => [key, priority])), taskColours: Object.fromEntries(tasks.filter(({ own }) => own).map(({ key, own }) => [key, own])), reveal: true },
  });

  return element("div", { class: "day", "aria-hidden": "true" },
    dayLabel && element("p", { class: "dim", text: dayLabel }),
    ...tasks.map(({ key, title, colour, isGone }) => chip({ key, title, colour, isGone })),
    ...extra, element("style", { text: `${scope}{${css}}` }));
}

let names;

// Long names in a preview slide the way they do on Calendar.
export function scrollPreview(settings) {
  names ??= createNameScroll({
    readMode: () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "off" : document.body.dataset.scroll),
  });
  document.body.dataset.scroll = settings.enabled ? settings.scrollNames : "off";
  names.update([...document.querySelectorAll("section:not([hidden]) [data-eventchip]")].map((element) => ({ element })));
}
