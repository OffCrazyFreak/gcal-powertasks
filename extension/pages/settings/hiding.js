import { element } from "../../ui/dom.js";
import { chip, preview } from "./preview.js";
import { subRows, toggleRow } from "./setting-row.js";

export const hidesSomething = ({ settings }) => settings.hideDone || settings.hidePast
  || Object.values(settings.lists).some(({ shown }) => shown === false);

export function hidingSection(overview, actions) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);
  const { settings } = overview;
  const peeking = settings.reveal && element("div", { class: "note warning" },
    element("p", { text: "Hidden items are showing for now." }),
    element("button", { type: "button", class: "tonal", "data-focus": "reveal", text: "Hide them again", onclick: () => actions.change({ reveal: false }) }));

  return [
    peeking,
    toggle("hideDone", "Hide finished tasks", "Calendar’s view menu can do this too"),
    toggle("hidePast", "Hide past events", "An event disappears once it has ended"),
    subRows(settings.hidePast,
      toggle("keepTodayEvents", "Keep all of today", "Today’s ended events stay until tomorrow"),
      toggle("keepBirthdays", "Keep past birthdays", "Birthdays never disappear")),
  ];
}

export function hidingPreview(overview) {
  const { hideDone, hidePast, keepTodayEvents, keepBirthdays, reveal } = overview.settings;
  const past = hidePast && !reveal;
  const event = (title, isGone, colour, note) => chip({ key: `sample_${title}`, title, colour, isGone, note });
  const yesterday = preview(overview, [], {
    dayLabel: "Yesterday",
    extra: [event("Dentist", past, "#8e6aa8", "10:00"), event("Ana’s birthday", past && !keepBirthdays, "#7d6fa0")],
  });
  const today = preview(overview, [
    { key: "tasks_done", title: "Finished task", task: { done: true }, isGone: hideDone && !reveal },
    { key: "tasks_open", title: "Open task", task: {} },
  ], {
    dayLabel: "Today",
    extra: [event("Morning call, over", past && !keepTodayEvents, "#8e6aa8", "09:00"), event("Dinner, later", false, "#8e6aa8", "20:00")],
  });

  return element("div", { class: "days" }, yesterday, today);
}
