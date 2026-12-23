import { dayKey } from "../shared/dates.js";
import { exportSettings } from "../shared/settings-file.js";
import { element } from "../ui/dom.js";
import { readCalendarStatus } from "./calendar-status.js";
import { settingRow } from "./setting-row.js";

function download(settings) {
  const url = URL.createObjectURL(new Blob([exportSettings(settings)], { type: "application/json" }));

  element("a", { href: url, download: `gcal-powertasks-settings-${dayKey(new Date())}.json` }).click();
  URL.revokeObjectURL(url);
}

async function copyDiagnostics(button) {
  const page = await readCalendarStatus();

  if (page) await navigator.clipboard.writeText(page.diagnostics);
  button.textContent = page ? "Copied" : "Open Google Calendar first";
}

export function backupSection({ settings }, actions) {
  const file = element("input", {
    type: "file",
    accept: "application/json,.json",
    hidden: true,
    onchange: async () => actions.run("importSettings", { text: await file.files[0].text() }),
  });
  const button = (text, id, onclick) => element("button", { type: "button", class: "tonal", "data-focus": id, text, onclick });
  const copy = button("Copy diagnostics", "diagnostics", () => copyDiagnostics(copy));

  return [
    settingRow("Your settings", "Colours and options, saved as a file", element("span", { class: "buttons" },
      button("Export", "export", () => download(settings)), button("Import", "import", () => file.click()), file)),
    settingRow("Diagnostics", "Counts and ids for fixing problems, without task titles", copy),
  ];
}
