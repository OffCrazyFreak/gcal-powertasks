import { getAccessToken } from "./auth.js";

// Google's Tasks tool server is the only way to change a task's day without losing its time.
const URL = "https://tasksmcp.googleapis.com/mcp/v1";

async function post(body) {
  const token = await getAccessToken();

  return fetch(URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body,
  });
}

export async function callTool(name, args = {}) {
  const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });
  let response = await post(body);

  if (response.status === 401) {
    await chrome.storage.session.remove(["accessToken", "expiresAt"]);
    response = await post(body);
  }
  if (!response.ok) throw Object.assign(new Error(`Google Tasks answered ${response.status}.`), { status: response.status });

  const text = await response.text();
  // The answer may come as a server-sent event, with the JSON after "data:".
  const { result, error } = JSON.parse(text.slice(text.indexOf("{")));

  if (error || result.isError) throw new Error(error?.message ?? result.content?.[0]?.text ?? "Google Tasks refused.");

  return result.structuredContent ?? JSON.parse(result.content[0].text);
}
