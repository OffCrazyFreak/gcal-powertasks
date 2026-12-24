import { BROKER } from "../shared/broker.js";

// A client of your own (typed under Advanced, or in a local file) talks to Google directly.
export async function readOwnClient() {
  const { client } = await chrome.storage.local.get("client");

  if (client?.clientId && client.clientSecret) return client;

  try {
    const response = await fetch(chrome.runtime.getURL("config.local.json"));

    const local = await response.json();

    return local.clientId && local.clientSecret ? local : null;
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

// Where Google sends the sign-in answer, and the state that lets the server pass it on.
export function signInRoute(client, token) {
  const own = redirectUri();

  if (!client.callbackUrl || !own.endsWith(".chromiumapp.org/")) return { redirect: own, state: token };

  return { redirect: client.callbackUrl, state: `${new URL(own).hostname.split(".")[0]}.${token}` };
}

export async function describeClient() {
  const client = await readOwnClient();

  return { clientId: client?.clientId ?? "", hasSecret: Boolean(client?.clientSecret), hasServer: Boolean(BROKER.clientId), redirectUri: redirectUri() };
}

// A sign-in made with one client cannot be renewed by another.
async function forgetSignIn() {
  await chrome.storage.local.remove("refreshToken");
  await chrome.storage.session.remove(["accessToken", "expiresAt"]);
}

// Saving both fields empty goes back to the sign-in server.
export async function saveClient({ clientId = "", clientSecret = "" }, broker = BROKER) {
  const id = clientId.trim();
  const secret = clientSecret.trim();

  if (!id && !secret && broker.clientId) {
    const { client } = await chrome.storage.local.get("client");

    if (!client) return;
    await chrome.storage.local.remove("client");
    return forgetSignIn();
  }

  const current = await readOwnClient();

  // The saved secret is never shown, so an empty field next to the same ID means no change.
  if (!secret && id && current?.clientId === id) return;
  if (!id || !secret) throw new Error("Fill in both the client ID and the client secret.");

  const isSame = current?.clientId === id && current.clientSecret === secret;

  await chrome.storage.local.set({ client: { clientId: id, clientSecret: secret } });
  if (!isSame) await forgetSignIn();
}
