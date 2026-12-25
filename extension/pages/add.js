import { askToSendLink } from "../shared/data-consent.js";
import { dayKey } from "../shared/dates.js";
import { ask } from "../shared/messages.js";
import { PRIORITIES } from "../shared/priority.js";
import { element } from "../ui/dom.js";

const form = document.getElementById("add");
const { title, notes, link, list, day, priority } = form.elements;
const problem = form.querySelector(".problem");
let draft = {};

function fail(message) {
  problem.textContent = message;
  problem.hidden = false;
}

async function fill() {
  const key = new URLSearchParams(location.search).get("draft");
  const [saved, { lists, isConnected }] = await Promise.all([key ? chrome.storage.session.get(key) : {}, ask("readOverview")]);

  draft = saved[key] ?? {};
  // Read once, so selected text does not pile up in the session.
  if (key) await chrome.storage.session.remove(key);
  title.value = draft.title ?? "";
  notes.value = draft.notes ?? "";
  link.closest("label").hidden = !draft.link;
  list.append(...lists.map((entry) => element("option", { value: entry.id, text: entry.title })));
  priority.append(...Object.entries(PRIORITIES).map(([value, { label }]) => element("option", { value, text: label })));
  day.value = dayKey(new Date());
  if (!isConnected) return fail("Connect Google Tasks from the PowerTasks toolbar menu first.");
  form.querySelector("fieldset").disabled = false;
  title.focus();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = form.querySelector("button");
  // Firefox asks only straight from the click, before anything is awaited.
  const mayLink = draft.link && link.checked ? askToSendLink() : Promise.resolve(false);

  button.disabled = true;
  try {
    const withLink = (await mayLink) ? [notes.value, draft.link].filter(Boolean).join("\n\n") : notes.value;

    // Google keeps 8192 characters, and cutting would break the link at the end.
    if (withLink.length > 8192) throw new Error("The notes and the link are too long together. Shorten the notes.");

    const { warning } = await ask("createTask", { title: title.value, notes: withLink, list: list.value, day: day.value, priority: priority.value });

    // The button stays off: the task is there already.
    if (warning) return fail(warning);
    window.close();
  } catch (error) {
    fail(error.message);
    button.disabled = false;
  }
});

fill().catch((error) => fail(error.message));
