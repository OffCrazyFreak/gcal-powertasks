import { element } from "../ui/dom.js";
import { settingRow } from "./setting-row.js";

export async function shortcutsSection() {
  const commands = await chrome.commands.getAll();
  const row = (command, title) => {
    const { shortcut } = commands.find(({ name }) => name === command) ?? {};

    return settingRow(title, "Change it in opera://extensions/shortcuts",
      element("span", { class: "field", text: shortcut || "Not set" }));
  };

  return [row("toggle-colours", "Colours on or off"), row("move-now", "Move now")];
}
