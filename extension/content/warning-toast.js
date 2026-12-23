import { element } from "../ui/dom.js";

export function createToast(readDiagnostics) {
  let toast = null;
  let dismissed = "";

  async function copy(button) {
    await navigator.clipboard.writeText(readDiagnostics());
    button.textContent = "Copied";
  }

  function build({ kind, message }) {
    const copyButton = element("button", { type: "button", text: "Copy diagnostics", onclick: () => copy(copyButton) });
    const dismiss = element("button", {
      type: "button",
      text: "Dismiss",
      onclick: () => {
        dismissed = kind;
        toast.remove();
      },
    });

    return element("div", { class: "powertasks-toast", role: "status" },
      element("p", { text: `gCal PowerTasks: ${message}` }), copyButton, dismiss);
  }

  return {
    show(warning) {
      toast?.remove();
      toast = null;

      if (!warning || warning.kind === dismissed) return;

      toast = build(warning);
      document.body.append(toast);
    },
  };
}
