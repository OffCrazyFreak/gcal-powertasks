import assert from "node:assert/strict";
import { test } from "node:test";

import { shiftDay, sinceLabel } from "../extension/shared/dates.js";
import { moveWindow, planMoves } from "../extension/shared/move-plan.js";
import { normaliseSettings } from "../extension/shared/settings.js";

const restId = (id) => Buffer.from(id).toString("base64url");
const lists = [{ id: restId("0:0"), title: "To Do" }, { id: restId("abc"), title: "Work" }];
const toolLists = [{ id: "~default", title: "To Do" }, { id: "abc", title: "Work" }];
const task = { id: "t", taskListId: "abc", title: "Call", scheduledDate: "2026-01-01", link: "https://tasks.google.com/task/web1?x=1" };
const plan = (tasks, listSettings = {}, repeating) =>
  planMoves({ tasks, toolLists, lists, settings: normaliseSettings({ lists: listSettings, repeating }), today: "2026-01-08" });

test("the window is the last days before today", () => {
  assert.deepEqual(moveWindow("2026-03-01", 30), { startDate: "2026-01-30", endDate: "2026-02-28" });
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
});

test("tasks move from both kinds of list id and keep their time", () => {
  const [work, other] = plan([{ ...task, scheduledTime: "06:00:00" }, { ...task, id: "u", taskListId: "~default" }]);

  assert.deepEqual(work, { id: "t", webId: "web1", list: restId("abc"), title: "Call", from: "2026-01-01", time: "06:00:00", deadline: "" });
  assert.equal(other.list, restId("0:0"));
});

test("finished, unknown and left-out tasks stay", () => {
  assert.deepEqual(plan([{ ...task, completed: true }, { ...task, taskListId: "gone" }]), []);
  assert.deepEqual(plan([task], { [restId("abc")]: { colour: "#000000", shown: true, move: false } }), []);
});

test("the label names the weekday, then the date", () => {
  assert.equal(sinceLabel("2026-12-22", "2026-12-23"), "since Tue");
  assert.equal(sinceLabel("2026-12-03", "2026-12-23"), "since 3 Dec");
});

test("a default list sharing its name is left alone", () => {
  const twins = [...lists, { id: restId("zzz"), title: "To Do" }];

  assert.deepEqual(planMoves({ tasks: [{ ...task, taskListId: "~default" }], toolLists, lists: twins, settings: normaliseSettings() }), []);
});

test("repeating tasks move copy by copy, restart from the newest, or stay", () => {
  const daily = { ...task, recurrenceRule: { dailySchedule: {} } };
  const copies = [daily, { ...daily, id: "u", scheduledDate: "2026-01-02" }];
  const moved = (repeating) => plan(copies, {}, repeating).map(({ id, isSeries }) => [id, Boolean(isSeries)]);

  assert.deepEqual(moved(), [["t", false], ["u", false]]);
  assert.deepEqual(moved("series"), [["u", true]]);
  assert.deepEqual(moved("off"), []);
});

test("a repeat that cannot restart today has its copy moved instead", () => {
  // 2026-01-08 is a Thursday.
  const weekly = (daysOfWeek, extra) => ({ ...task, recurrenceRule: { weeklySchedule: { daysOfWeek }, ...extra } });
  const restarts = (copy) => Boolean(plan([copy], {}, "series")[0].isSeries);

  assert.equal(restarts(weekly(["WEDNESDAY"])), true);
  assert.equal(restarts(weekly(["MONDAY", "THURSDAY"])), true);
  assert.equal(restarts(weekly(["MONDAY", "WEDNESDAY"])), false);
  assert.equal(restarts(weekly(["WEDNESDAY"], { endDate: "2026-01-07" })), false);
});

test("copies on one day may be two repeats, so none of them restarts", () => {
  const daily = { ...task, recurrenceRule: { dailySchedule: {} } };

  assert.deepEqual(plan([daily, { ...daily, id: "u" }], {}, "series").map(({ id, isSeries }) => [id, Boolean(isSeries)]),
    [["t", false], ["u", false]]);
});
