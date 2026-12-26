import assert from "node:assert/strict";
import { test } from "node:test";
import { normaliseSettings } from "../extension/shared/settings.js";

import { buildCss } from "../extension/shared/chip-css.js";
import { DEFAULTS } from "../extension/shared/settings.js";

const task = { id: "t", list: "l", done: false, deadline: "" };
const lists = { l: { colour: "#4285f4", shown: true } };

function css(overrides = {}, settings = {}, extra = {}) {
  return buildCss({
    matched: new Map([["tasks_a", { ...task, ...overrides }]]),
    settings: { ...DEFAULTS, lists, ...settings },
    today: "2026-05-10",
    surface: "#ffffff",
    ...extra,
  });
}

test("an open task is filled with its list colour, only where Calendar colours", () => {
  assert.ok(css().includes('[data-eventid="tasks_a"]'));
  assert.ok(css().includes("background-color:#4285f4!important"));
  assert.ok(css().includes('[style*="background-color"]'));
});

test("master switch off gives no rules", () => {
  assert.equal(css({}, { enabled: false }), "");
});

test("a finished task looks different, unless fading is off", () => {
  assert.ok(css({ done: true }).includes("line-through"));
  assert.ok(!css({ done: true }, { fadeFinished: false, strikeFinished: false }).includes("line-through"));
  assert.ok(css({ done: true }, {}, { isSchedule: true }).includes("opacity"));
});

test("styles differ", () => {
  const looks = ["solid", "faded", "outline"].map((style) => css({}, { style }));

  assert.equal(new Set(looks).size, 3);
});

test("a passed deadline is marked, a future or finished one is not", () => {
  assert.ok(css({ deadline: "2026-05-09" }).includes("#b3261e"));
  assert.ok(css({ deadline: "2026-05-07" }).includes('content:"3d"'));
  assert.ok(css({ deadline: "2026-05-09" }).includes("background-color:#4285f4!important"));
  assert.ok(css({ deadline: "2026-05-09" }, {}, { surface: "#1e1f20" }).includes("#8c1d18"));
  assert.ok(css({ deadline: "2026-05-09" }, {}, { isSchedule: true }).includes("outline:2px solid #b3261e"));
  assert.ok(!css({ deadline: "2026-05-10" }).includes("#b3261e"));
  assert.ok(!css({ deadline: "2026-05-09", done: true }).includes("#b3261e"));
  assert.ok(!css({ deadline: "2026-05-09" }, { deadlineWarning: false }).includes("#b3261e"));
});

test("a hidden list is hidden and a single-task colour wins", () => {
  assert.ok(css({}, { lists: { l: { colour: "#4285f4", shown: false } } }).includes("display:none"));
  assert.ok(css({}, { taskColours: { t: "#d50000" } }).includes("#d50000"));
  assert.ok(!css({}, { taskColours: { t: "#d50000" }, singleTaskColours: false }).includes("#d50000"));
});

test("finished tasks are hidden only when asked", () => {
  assert.ok(css({ done: true }, { hideDone: true }).includes("display:none"));
  assert.ok(!css({ done: true }).includes("display:none"));
  assert.ok(!css({ done: false }, { hideDone: true }).includes("display:none"));
});

test("Calendar's own due entry gets the list colour on its edge", () => {
  const matched = new Map([["tasks_/dl_a", { ...task, deadline: "2026-05-09" }]]);

  assert.ok(css({}, {}, { matched }).includes("box-shadow:inset 4px 0 0 #4285f4"));
  assert.ok(css({}, {}, { matched }).includes("padding-left:10px!important"));
  assert.ok(!css({}, {}, { matched }).includes('content:"1d"'));
});

test("late marks, due edges, strike-through and reveal follow their settings", () => {
  const late = { deadline: "2026-05-09" };

  assert.ok(css(late, { lateStyle: "text" }).includes('content:"1d late"'));
  assert.ok(css(late, { lateStyle: "outline" }).includes("outline:2px solid"));
  assert.ok(!css({ done: true }, { strikeFinished: false }).includes("line-through"));
  assert.ok(!css({ done: true }, { hideDone: true, reveal: true }).includes("display:none"));

  const matched = new Map([["tasks_/dl_a", { ...task, ...late }]]);

  assert.ok(!css({}, { dueEdge: false }, { matched }).includes("inset 4px"));
});

test("a late task is marked on its schedule dot, and a faded name is dimmed only once", () => {
  assert.ok(css({ deadline: "2026-05-09" }, {}, { isSchedule: true }).includes('[style*="border-color"]{outline:2px solid'));
  assert.ok(css({ done: true }).includes("opacity:1!important}"));
});

test("finished names are crossed out or not, whether or not they are faded", () => {
  const done = { done: true };

  assert.ok(css(done, { fadeFinished: false, strikeFinished: true }).includes("text-decoration:line-through!important"));
  assert.ok(css(done, { fadeFinished: false, strikeFinished: false }).includes("text-decoration:none!important"));
  assert.ok(!css({}, { fadeFinished: false }).includes("text-decoration"));
});

test("priority bars replace the moved tag unless asked for, and the mark can change or go", () => {
  const matched = new Map([["tasks_a", { id: "a", list: "l", since: "2026-06-09" }]]);
  const css = (more) => buildCss({ matched, today: "2026-06-10", surface: "#ffffff",
    settings: { ...normaliseSettings({ priorities: { a: "high" }, lists: { l: { colour: "#4285f4", shown: true } }, ...more }) } });

  assert.ok(!css({}).includes("↩") && css({}).includes("data:image/svg+xml"));
  assert.ok(css({ tagBesidePriority: true }).includes("↩"));
  assert.ok(css({ priorityMark: "edge" }).includes("↩") && !css({ priorityMark: "edge" }).includes("svg+xml"));
  assert.ok(!css({ priorityMark: "off" }).includes("svg+xml"));
});

test("priority edges follow the corners and keep the separator, outline and title spacing", () => {
  const edge = css({}, { priorities: { t: "high" }, priorityMark: "edge", style: "outline" });

  assert.ok(edge.includes("box-shadow:inset 4px 0 0 #bf8700,inset 5px 0 0 #fff,var(--powertasks-outline,"));
  assert.ok(edge.includes("--powertasks-outline:inset 0 0 0 2px #4285f4"));
  assert.ok(edge.includes("padding-left:10px!important"));
});

test("the start day has its own space beside a late badge", () => {
  const moved = { since: "2026-05-05", deadline: "2026-05-09" };

  for (const lateStyle of ["tag", "text"]) {
    const rules = css(moved, { lateStyle });
    assert.match(rules, /span:has\(> span\)::after\{content:"↩ Tue"/);
    assert.ok(rules.includes('&[role="button"] > span:has(> span)::after'));
    assert.ok(rules.includes('content:"1d'));
    assert.ok(rules.includes('--powertasks-start:"  ↩ Tue"'));
    assert.doesNotMatch(rules, /:has\([^)]*:has\(/);
    assert.ok(rules.includes('var(--powertasks-start,"")'));
  }
});

test("Calendar's separate Due chip keeps its moved day without a late badge", () => {
  const moved = { ...task, since: "2026-05-05", deadline: "2026-05-09" };
  const rules = css({}, {}, { matched: new Map([["tasks_/dl_a", moved]]) });

  assert.ok(rules.includes('[style*="background-color"]::after{content:"↩ Tue"'));
  assert.ok(!rules.includes("--powertasks-start"));
});
