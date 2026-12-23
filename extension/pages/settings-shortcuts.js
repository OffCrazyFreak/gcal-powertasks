import { element } from "../ui/dom.js";
import { settingRow } from "./setting-row.js";

export async function shortcutsSection() {
  const commands = await chrome.commands.getAll();
  const { shortcut } = commands.find(({ name }) => name === "toggle-colours") ?? {};

  return [
    settingRow("Colours on or off", "Change it in opera://extensions/shortcuts",
      element("span", { class: "field", text: shortcut || "Not set" })),
  ];
}
