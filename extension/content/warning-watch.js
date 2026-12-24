import { ask } from "../shared/messages.js";
import { createToast } from "./warning-toast.js";

const PATIENCE = 8000;

// Calendar draws in steps, so a problem has to last before it is shown.
export function createWarningWatch({ readDiagnostics }) {
  const toast = createToast(readDiagnostics);
  let shown = null;
  let pending = null;
  let timer = 0;

  function show(warning) {
    shown = warning;
    toast.show(warning);
    ask("reportWarning", { hasWarning: Boolean(warning) }).catch(() => {});
  }

  return {
    get current() {
      return shown;
    },
    stop: () => clearTimeout(timer),
    update(warning) {
      if (warning?.message === pending?.message) return;

      pending = warning;
      clearTimeout(timer);

      if (warning) timer = setTimeout(() => show(warning), PATIENCE);
      else if (shown) show(null);
    },
  };
}
