// Google allows 30 changes a minute, counted across moving and every other change.
const MOST = 29;
const MINUTE = 60 * 1000;

let queue = Promise.resolve();

// Kept in the session, as the worker can be stopped and started again within the minute.
async function waitForRoom() {
  let { recentWrites: recent = [] } = await chrome.storage.session.get("recentWrites");

  recent = recent.filter((at) => Date.now() - at < MINUTE);
  if (recent.length >= MOST) {
    await new Promise((resolve) => setTimeout(resolve, recent[0] + MINUTE - Date.now()));
    recent.shift();
  }
  recent.push(Date.now());
  await chrome.storage.session.set({ recentWrites: recent });
}

export function paceWrite() {
  queue = queue.then(waitForRoom);

  return queue;
}
