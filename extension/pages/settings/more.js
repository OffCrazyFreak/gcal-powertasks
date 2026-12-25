import { CHOICES } from "../../shared/settings.js";
import { element } from "../../ui/dom.js";
import { diagnosticsRow } from "./backup.js";
import { clientSection } from "./client.js";
import { reviewRow } from "./review.js";
import { choiceRow, toggleRow } from "./setting-row.js";

export function moreSection(overview, actions, { shortcuts, client }) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);

  return [
    element("h3", { text: "Toolbar menu" }),
    choiceRow(overview, actions, "startTab", "Opens on", "The tab you see first", CHOICES.startTab, { today: "Today", lists: "Lists" }),
    toggle("panelButton", "Side panel button", "Opens the same view beside any website"),
    toggle("quickAdd", "Add by right-click", "“Add to Google Tasks” on a page, link or selected text"),
    element("h3", { text: "Calendar" }),
    toggle("keepEventEnd", "Keep an event’s end time", "Changing the start in Calendar’s event editor leaves the end where it is"),
    toggle("showWarnings", "Tell me when something breaks", "A message inside Calendar when tasks cannot be coloured"),
    element("h3", { text: "Keyboard shortcuts" }),
    ...shortcuts,
    element("h3", { text: "Help" }),
    diagnosticsRow(),
    reviewRow(),
    clientSection({ client }, actions),
  ];
}
