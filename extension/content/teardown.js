import { DETAILS_MARK, PAST_MARK } from "../shared/calendar-format.js";
import { restoreLayout } from "./reflow.js";

// Takes back everything added to Calendar's page, so hidden lists show again without a reload.
export function removeFromPage() {
  restoreLayout();
  document.querySelectorAll("#powertasks-colours, #powertasks-page, .powertasks-toast, .powertasks-row, .powertasks-tip, #powertasks-move").forEach((node) => node.remove());
  document.querySelectorAll(`[${DETAILS_MARK}]`).forEach((node) => node.removeAttribute(DETAILS_MARK));
  document.querySelectorAll(`[${PAST_MARK}]`).forEach((node) => node.removeAttribute(PAST_MARK));
}
