const BASE = "https://tasks.googleapis.com/tasks/v1";

export async function listAll(path, token, params = {}) {
  const items = [];
  let pageToken = "";

  do {
    const query = new URLSearchParams({ maxResults: "100", ...params, ...(pageToken && { pageToken }) });
    const response = await fetch(`${BASE}${path}?${query}`, { headers: { Authorization: `Bearer ${token}` } });

    if (response.status === 401) await chrome.storage.session.remove(["accessToken", "expiresAt"]);
    if (!response.ok) throw new Error(`Google Tasks answered ${response.status}.`);

    const data = await response.json();

    items.push(...(data.items ?? []));
    pageToken = data.nextPageToken ?? "";
  } while (pageToken);

  return items;
}
