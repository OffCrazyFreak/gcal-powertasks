import { BROKER } from "../shared/broker.js";

// A client of your own (typed under Advanced, or in a local file) talks to Google directly.
export async function readOwnClient() {
  const { client } = await chrome.storage.local.get("client");

  if (client?.clientId && client.clientSecret) return client;

  try {
    const response = await fetch(chrome.runtime.getURL("config.local.json"));

    return await response.json();
  } catch {
    return null;
  }
}

// Without one, the sign-in server holds the secret.
export async function readClient(broker = BROKER) {
  return (await readOwnClient()) ?? (broker.clientId ? broker : null);
}

// Google refuses Firefox's own redirect domain, but Firefox also accepts this loopback address.
export function redirectUri() {
  const url = chrome.identity.getRedirectURL();
  const { hostname } = new URL(url);

  return hostname.endsWith(".extensions.allizom.org") ? `http://127.0.0.1/mozoauth2/${hostname.split(".")[0]}` : url;
}

export async function describeClient() {
  const client = await readOwnClient();

  return { clientId: client?.clientId ?? "", hasSecret: Boolean(client?.clientSecret), hasServer: Boolean(BROKER.clientId), redirectUri: redirectUri() };
}

export async function saveClient({ clientId = "", clientSecret = "" }) {
  const id = clientId.trim();
  const secret = clientSecret.trim();

  if (!id || !secret) throw new Error("Fill in both the client ID and the client secret.");

  const current = await readOwnClient();
  const isSame = current?.clientId === id && current.clientSecret === secret;

  await chrome.storage.local.set({ client: { clientId: id, clientSecret: secret } });
  if (isSame) return;
  // A sign-in made with another client cannot be renewed by this one.
  await chrome.storage.local.remove("refreshToken");
  await chrome.storage.session.remove(["accessToken", "expiresAt"]);
}
