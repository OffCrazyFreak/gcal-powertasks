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
  const [{ draft: saved = {} }, { lists, isConnected }] = await Promise.all([chrome.storage.session.get("draft"), ask("readOverview")]);

  draft = saved;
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

    await ask("createTask", { title: title.value, notes: withLink, list: list.value, day: day.value, priority: priority.value });
    window.close();
  } catch (error) {
    fail(error.message);
    button.disabled = false;
  }
});

fill().catch((error) => fail(error.message));
