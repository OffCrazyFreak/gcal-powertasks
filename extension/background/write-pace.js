// Google allows 30 changes a minute, counted across moving and every other change.
const BURST = 25;
const MINUTE = 60 * 1000;
const GAP_MS = 2100;

let recent = [];

export async function paceWrite() {
  recent = recent.filter((at) => Date.now() - at < MINUTE);
  if (recent.length >= BURST) await new Promise((resolve) => setTimeout(resolve, GAP_MS));
  recent.push(Date.now());
}
