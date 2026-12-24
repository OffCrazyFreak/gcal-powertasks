import { element } from "../../ui/dom.js";
import { settingRow } from "./setting-row.js";

function whereToChange(agent) {
  if (agent.includes("Firefox")) return "Change it in Add-ons, under the gear, Manage Extension Shortcuts";

  const scheme = agent.includes("OPR/") ? "opera" : agent.includes("Edg/") ? "edge" : "chrome";

  return `Change it in ${scheme}://extensions/shortcuts`;
}

export async function shortcutsSection() {
  const commands = await chrome.commands.getAll();
  const row = (command, title) => {
    const { shortcut } = commands.find(({ name }) => name === command) ?? {};

    return settingRow(title, "",
      element("span", { class: "field", text: shortcut || "Not set" }));
  };

  return [row("toggle-colours", "Colours on or off"), row("toggle-hidden", "Show or hide what is hidden"), row("move-now", "Move now"),
    element("small", { class: "dim after", text: whereToChange(navigator.userAgent) })];
}
