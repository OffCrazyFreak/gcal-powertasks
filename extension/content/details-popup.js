import { editorControls, CHIP_KEY_ATTRIBUTE, DETAILS_MARK, parseChipKey, EVENT_CHIP, QUESTION_FIELD } from "../shared/calendar-format.js";
import { colourFor } from "../shared/settings.js";
import { createColourMenu } from "../ui/colour-menu.js";
import { element } from "../ui/dom.js";
import { taskFields } from "./task-fields.js";

const ROW = "powertasks-row";
const COPY_MARK = "data-powertasks-copy";
const CLICK_AGE = 5000;

const isQuestion = (dialog) => Boolean(dialog.querySelector(QUESTION_FIELD));

function isVisible(node) {
  return node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden";
}

function onlyButtons(node) {
  if (node.matches('button,[role="button"]')) return true;
  return node.childElementCount > 0 && [...node.children].every(onlyButtons);
}

// The dialog is an invisible frame; the row goes inside its card, above the button bar.
function insertIntoCard(dialog, row, save) {
  if (save) {
    let bar = save;
    // Keep wrappers around the button intact, including a sibling Cancel button.
    while (bar.parentElement !== dialog) {
      const siblings = [...bar.parentElement.children].filter((node) => node !== row && node !== bar && node.offsetHeight);
      if (siblings.some((node) => !onlyButtons(node))) break;
      bar = bar.parentElement;
    }
    if (bar.previousElementSibling !== row) bar.before(row);
    return;
  }
  if (row.isConnected) return;

  const shown = (node) => [...node.children].filter((child) => child.offsetWidth > 0);
  let column = dialog;
  let parts = shown(column);

  while (parts.length === 1) {
    column = parts[0];
    parts = shown(column);
  }

  // Not laid out yet: a later change to the page tries again.
  if (!parts.length) return;
  column.insertBefore(row, parts.at(-1));
}

// Calendar reuses popup nodes, so a mark must not outlive the task it was made for.
function forget(dialog) {
  dialog.removeAttribute(DETAILS_MARK);
  dialog.removeAttribute(COPY_MARK);
  dialog.querySelector(`.${ROW}`)?.remove();
}

function forgetAll() {
  document.querySelectorAll(`[${DETAILS_MARK}]`).forEach(forget);
}

function colourPicker(task, colour, onPick) {
  const dot = element("i");
  const menu = createColourMenu({ id: "details", value: colour, resetLabel: "Use the list colour", onPick: (next) => onPick(task.id, next) });
  const toggle = element("button", {
    type: "button",
    "aria-expanded": "false",
    onclick: () => {
      menu.hidden = !menu.hidden;
      toggle.setAttribute("aria-expanded", String(!menu.hidden));
    },
  }, dot, element("span", { text: "Task colour" }));

  dot.style.background = colour ?? "";
  menu.hidden = true;

  return [toggle, menu];
}

function buildRow(task, settings, handlers, signature) {
  const colour = colourFor(task, settings);
  const row = element("div", { class: ROW, "data-task": signature },
    settings.taskFields && !task.isCopy && taskFields(task, settings.priorities[task.id], handlers),
    ...(settings.singleTaskColours ? colourPicker(task, colour, handlers.onPick) : []));

  // Calendar's own shortcuts must not take what is typed here; Escape still closes the box.
  row.onkeydown = (event) => event.key !== "Escape" && event.stopPropagation();

  return row;
}

export function createDetailsPopup({ onPick, onPriority, onDeadline, onClose }) {
  let clicked = null;
  let openCount = 0;

  function noteClick(event) {
    const target = event.target.closest?.(`[${CHIP_KEY_ATTRIBUTE}]`);

    if (target?.closest(EVENT_CHIP)) {
      const key = target.getAttribute(CHIP_KEY_ATTRIBUTE);

      clicked = { key, at: Date.now() };
      forgetAll();
    } else if (!event.target.closest?.('[role="dialog"]')) {
      // Some other dialog, such as "Create", must not inherit the last task.
      clicked = null;
      forgetAll();
    }
  }

  function keyFor(dialog) {
    const own = [...dialog.querySelectorAll(`[${CHIP_KEY_ATTRIBUTE}]`)]
      .map((node) => node.getAttribute(CHIP_KEY_ATTRIBUTE))
      .find(parseChipKey);

    return own ?? (clicked && Date.now() - clicked.at < CLICK_AGE ? clicked.key : null);
  }

  document.addEventListener("click", noteClick, true);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") noteClick(event);
  }, true);

  return function update({ settings, findTask }) {
    // A dialog that lists chips is "+N more", not the details of one task.
    const dialogs = [...document.querySelectorAll('[role="dialog"]')].filter((dialog) => !dialog.querySelector(EVENT_CHIP));
    let count = 0;

    for (const dialog of dialogs) {
      if (!isVisible(dialog) || isQuestion(dialog)) {
        forget(dialog);
        continue;
      }

      const key = keyFor(dialog);
      const byKey = findTask(key);
      const marked = byKey ?? findTask(null, dialog.getAttribute(DETAILS_MARK));
      // Once the click is forgotten, the box itself remembers that it shows a copy.
      const task = marked && !byKey && dialog.hasAttribute(COPY_MARK) ? { ...marked, isCopy: true } : marked;
      const row = dialog.querySelector(`.${ROW}`);

      if (!task || !settings.enabled) {
        row?.remove();
        continue;
      }

      const colour = settings.singleTaskColours ? colourFor(task, settings) : "";
      const { save, hasDeadline } = editorControls(dialog);
      const signature = [hasDeadline, task.id, task.isCopy, settings.taskFields, colour, settings.priorities[task.id], task.deadline].join(" ");

      count += 1;
      dialog.setAttribute(DETAILS_MARK, task.id);
      dialog.toggleAttribute(COPY_MARK, Boolean(task.isCopy));
      // With everything in it switched off there is no row, but closing the box still counts.
      if (!(settings.singleTaskColours || (settings.taskFields && !task.isCopy))) {
        row?.remove();
        continue;
      }
      if (row?.dataset.task === signature) {
        insertIntoCard(dialog, row, save);
        continue;
      }

      const focused = row?.contains(document.activeElement) ? document.activeElement.dataset.focus ?? "" : null;
      const next = buildRow(task, settings, { onPick, onPriority, onDeadline, hasDeadline }, signature);

      row?.remove();
      insertIntoCard(dialog, next, save);
      // Keeps focus inside the box, so Escape still closes it.
      if (focused !== null) (next.querySelector(`[data-focus="${focused}"]`) ?? next.querySelector("select,button"))?.focus();
    }

    if (count < openCount) onClose();
    openCount = count;
  };
}
