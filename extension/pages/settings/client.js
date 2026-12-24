import { element } from "../../ui/dom.js";
import { settingRow } from "./setting-row.js";

// Kept here, because a background change redraws the page while someone is typing.
const typed = {};
let isOpen;

function field(name, label, value, type, placeholder) {
  return element("input", {
    type, class: "field wide", value: typed[name] ?? value, placeholder, "data-focus": name, "aria-label": label,
    autocomplete: "off", spellcheck: "false",
    oninput: (event) => { typed[name] = event.target.value; },
  });
}

function useHint({ hasServer }) {
  const hint = "Press Connect again afterwards.";

  return hasServer ? `${hint} Save both fields empty to use one-click sign-in.` : hint;
}

export function clientSection({ client }, actions) {
  const save = element("button", {
    type: "button", class: "tonal", "data-focus": "saveClient", text: "Save",
    onclick: () => actions.run("saveClient", { clientId: typed.clientId ?? client.clientId, clientSecret: typed.clientSecret }),
  });
  const copy = element("button", {
    type: "button", class: "text", text: "Copy",
    onclick: async (event) => {
      await navigator.clipboard.writeText(client.redirectUri);
      event.target.textContent = "Copied";
    },
  });

  return element("details", { open: isOpen ?? (!client.hasSecret && !client.hasServer), ontoggle: (event) => { isOpen = event.target.open; } },
    element("summary", { text: "Advanced: your own Google client" }),
    settingRow("Redirect address", `Add this to your Google client: ${client.redirectUri}`, copy),
    settingRow("Client ID", "From your Google Cloud web client", field("clientId", "Client ID", client.clientId, "text", "")),
    settingRow("Client secret", "Stays in this browser", field("clientSecret", "Client secret", "", "password", client.hasSecret ? "Saved" : "")),
    settingRow("Use this client", useHint(client), save));
}
