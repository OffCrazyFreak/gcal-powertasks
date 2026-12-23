import { connect, getAccessToken } from "./auth.js";
import { listAll } from "./tasks-api.js";

// The refresh token must never be readable from a page script.
chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });

async function summary() {
  const token = await getAccessToken();
  const lists = await listAll("/users/@me/lists", token);

  return Promise.all(
    lists.map(async (list) => {
      const open = await listAll(`/lists/${list.id}/tasks`, token, { showCompleted: "false" });

      return { title: list.title, open: open.length };
    }),
  );
}

const handlers = { connect: () => connect().then(summary), summary };

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !handlers[message.type]) return false;

  handlers[message.type]().then(
    (lists) => reply({ lists }),
    (error) => reply({ error: error.message }),
  );

  return true;
});
