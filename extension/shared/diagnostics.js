import { shareableKey } from "./calendar-format.js";

// Only counts and opaque ids go in here, never task titles or list names.
export function diagnosticsText({ version, browser, language, view, isSchedule, chips, matched, fromTitles, lost, tasks, warning }) {
  const count = (kind) => chips.filter((chip) => chip.kind === kind).length;

  return [
    `gCal PowerTasks ${version}`,
    `Browser: ${browser}`,
    `Calendar: language ${language || "unknown"}, view ${view?.view ?? "other"}${isSchedule ? " (schedule)" : ""}`,
    `Task chips on the page: ${count("task")} task, ${count("deadline")} deadline, ${count("block")} time block`,
    `Coloured: ${matched} (${fromTitles} matched by title)`,
    `Without a match: ${lost.length}`,
    ...lost.slice(0, 5).map(({ key }) => `  ${shareableKey(key)}`),
    `Tasks read from Google: ${tasks}`,
    `Warning: ${warning?.kind ?? "none"}`,
  ].join("\n");
}
