const BASE = "https://tasks.googleapis.com/tasks/v1";

async function request(path, token, { method = "GET", body } = {}) {
  const headers = { Authorization: `Bearer ${token}`, ...(body && { "Content-Type": "application/json" }) };
  const response = await fetch(`${BASE}${path}`, { method, headers, ...(body && { body: JSON.stringify(body) }) });

  if (response.status === 401) await chrome.storage.session.remove(["accessToken", "expiresAt"]);
  if (!response.ok) throw new Error(`Google Tasks answered ${response.status}.`);

  return response.status === 204 ? null : response.json();
}

export async function listAll(path, token, params = {}) {
  const items = [];
  let pageToken = "";

  do {
    const query = new URLSearchParams({ maxResults: "100", ...params, ...(pageToken && { pageToken }) });
    const data = await request(`${path}?${query}`, token);

    items.push(...(data.items ?? []));
    pageToken = data.nextPageToken ?? "";
  } while (pageToken);

  return items;
}

const tasksOf = (list) => `/lists/${encodeURIComponent(list)}/tasks`;
const oneTask = (list, id) => `${tasksOf(list)}/${encodeURIComponent(id)}`;

export const insertTask = (list, body, token) => request(tasksOf(list), token, { method: "POST", body });
export const patchTask = (list, id, body, token) => request(oneTask(list, id), token, { method: "PATCH", body });
export const deleteTask = (list, id, token) => request(oneTask(list, id), token, { method: "DELETE" });
export const moveToList = (list, id, destination, token) =>
  request(`${oneTask(list, id)}/move?${new URLSearchParams({ destinationTasklist: destination })}`, token, { method: "POST" });
