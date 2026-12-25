import { askToSendSettings } from "../../shared/data-consent.js";
import { dayKey, stampLabel } from "../../shared/dates.js";
import { exportSettings, importRisks, importSettings } from "../../shared/settings-file.js";
import { switchControl } from "../../ui/controls.js";
import { element } from "../../ui/dom.js";
import { termsLine } from "../../ui/terms-line.js";
import { readCalendarStatus } from "../calendar-status.js";
import { settingRow } from "./setting-row.js";

function download(settings) {
  const url = URL.createObjectURL(new Blob([exportSettings(settings)], { type: "application/json" }));

  element("a", { href: url, download: `powertasks-settings-${dayKey(new Date())}.json` }).click();
  URL.revokeObjectURL(url);
}

// An unreadable file goes on to the background, which says what is wrong with it.
function mayImport(settings, text) {
  try {
    const risks = importRisks(settings, importSettings(text));

    return !risks.length || confirm(`Import these settings? ${risks.join(" ")}`);
  } catch {
    return true;
  }
}

async function copyDiagnostics(button) {
  const page = await readCalendarStatus();

  if (page) await navigator.clipboard.writeText(page.diagnostics);
  button.textContent = page ? "Copied" : "Open Google Calendar first";
}

const ABOUT = "Settings and colours follow your Google account, in a hidden app folder. Turning it on asks Google for one more permission.";

function driveStatus({ syncDrive }, { at, error }) {
  if (!syncDrive) return ABOUT;
  if (error) return `Not synced: ${error}`;

  return at ? `Synced ${stampLabel(at)}` : ABOUT;
}

export function backupSection({ settings, driveSync, isConnected }, actions) {
  const sync = switchControl({
    id: "syncDrive", label: "Sync through Google Drive", isOn: settings.syncDrive,
    onChange: async (isOn) => {
      if (isOn && (await askToSendSettings())) return actions.run("enableDriveSync");

      return actions.change({ syncDrive: false });
    },
  });
  const file = element("input", {
    type: "file",
    accept: "application/json,.json",
    hidden: true,
    onchange: async () => {
      const [chosen] = file.files;

      if (!chosen) return;

      const text = await chosen.text();

      // Emptied, so the same file can be picked again.
      file.value = "";
      if (mayImport(settings, text)) await actions.run("importSettings", { text });
    },
  });
  const button = (text, id, onclick) => element("button", { type: "button", class: "tonal", "data-focus": id, text, onclick });
  return [
    settingRow("Sync through Google Drive", driveStatus(settings, driveSync), sync, settings.syncDrive && Boolean(driveSync.error)),
    // Switching sync on also signs in.
    !isConnected && termsLine(),
    settingRow("Your settings", "Colours and options, saved as a file", element("span", { class: "buttons" },
      button("Export", "export", () => download(settings)), button("Import", "import", () => file.click()), file)),
  ];
}

export function diagnosticsRow() {
  const copy = element("button", { type: "button", class: "tonal", "data-focus": "diagnostics", text: "Copy diagnostics", onclick: (event) => copyDiagnostics(event.target) });

  return settingRow("Diagnostics", "Counts and ids for fixing problems, without task titles", copy);
}
