import { signal } from "./parts.js";
import { TASKS } from "./tasks.js";

export const PLACEHOLDER = "Search all tasks";

// The top of the extension's toolbar menu, which is also its side panel (extension/pages/popup.js).
export const MENU_TOP = `<div class="menu-title"><b>PowerTasks</b><span class="switch on"><i></i></span></div>
<p class="menu-search"><span>${PLACEHOLDER}</span></p>
<div class="menu-tabs"><span class="open">Today</span><span>Lists</span><span>Select</span></div>`;

export function menuRow(id, day = "today") {
  const { title, list, rank } = TASKS[id];

  return `<li><i style="background:var(--${list})"></i><b>${title}</b>${rank === undefined ? "" : signal(rank)}<span>${day}</span></li>`;
}
