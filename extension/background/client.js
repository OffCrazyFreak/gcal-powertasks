// The Google OAuth client to sign in with: the one typed under Advanced, else a local config file.
export async function readClient() {
  const { client } = await chrome.storage.local.get("client");

  if (client?.clientId && client.clientSecret) return client;

  try {
    const response = await fetch(chrome.runtime.getURL("config.local.json"));

    return await response.json();
  } catch {
    return null;
  }
}

// Google refuses Firefox's own redirect domain, but Firefox also accepts this loopback address.
export function redirectUri() {
  const url = chrome.identity.getRedirectURL();
  const { hostname } = new URL(url);

  return hostname.endsWith(".extensions.allizom.org") ? `http://127.0.0.1/mozoauth2/${hostname.split(".")[0]}` : url;
}

export async function describeClient() {
  const client = await readClient();

  return { clientId: client?.clientId ?? "", hasSecret: Boolean(client?.clientSecret), redirectUri: redirectUri() };
}

export async function saveClient({ clientId = "", clientSecret = "" }) {
  const id = clientId.trim();
  const secret = clientSecret.trim();

  if (!id || !secret) throw new Error("Fill in both the client ID and the client secret.");

  const current = await readClient();
  const isSame = current?.clientId === id && current.clientSecret === secret;

  await chrome.storage.local.set({ client: { clientId: id, clientSecret: secret } });
  if (isSame) return;
  // A sign-in made with another client cannot be renewed by this one.
  await chrome.storage.local.remove("refreshToken");
  await chrome.storage.session.remove(["accessToken", "expiresAt"]);
}
