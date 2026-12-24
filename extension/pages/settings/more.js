import { element } from "../../ui/dom.js";
import { diagnosticsRow } from "./backup.js";
import { clientSection } from "./client.js";
import { toggleRow } from "./setting-row.js";

export function moreSection(overview, actions, { shortcuts, client }) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);

  return [
    toggle("keepEventEnd", "Keep an event’s end time", "Changing the start in Calendar’s event editor leaves the end where it is"),
    toggle("showWarnings", "Tell me when something breaks", "A message inside Calendar when tasks cannot be coloured"),
    element("h3", { text: "Keyboard shortcuts" }),
    ...shortcuts,
    element("h3", { text: "Help" }),
    diagnosticsRow(),
    clientSection({ client }, actions),
  ];
}
