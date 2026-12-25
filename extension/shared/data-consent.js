// Mozilla counts settings saved to the user's own Drive as data leaving the add-on, so Firefox has to ask.
const SENT = "technicalAndInteraction";

// Call straight from the click: Firefox refuses to ask after an await. Chrome has nothing to ask.
export function askToSendSettings() {
  return chrome.runtime.getBrowserInfo ? chrome.permissions.request({ data_collection: [SENT] }) : Promise.resolve(true);
}

export async function maySendSettings() {
  const { data_collection: allowed } = await chrome.permissions.getAll();

  return !allowed || allowed.includes(SENT);
}

// A page's address saved into a task counts for Mozilla as browsing activity. Call straight from the click.
export function askToSendLink() {
  return chrome.runtime.getBrowserInfo ? chrome.permissions.request({ data_collection: ["browsingActivity"] }) : Promise.resolve(true);
}
