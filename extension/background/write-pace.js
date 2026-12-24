// Google allows 30 changes a minute, counted across moving and every other change.
const MOST = 29;
const MINUTE = 60 * 1000;

let recent = [];
let queue = Promise.resolve();

async function waitForRoom() {
  recent = recent.filter((at) => Date.now() - at < MINUTE);
  if (recent.length >= MOST) {
    await new Promise((resolve) => setTimeout(resolve, recent[0] + MINUTE - Date.now()));
    recent.shift();
  }
  recent.push(Date.now());
}

export function paceWrite() {
  queue = queue.then(waitForRoom);

  return queue;
}
