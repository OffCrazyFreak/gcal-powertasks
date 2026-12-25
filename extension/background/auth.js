import { TERMS } from "../shared/terms.js";
import { readClient, signInRoute } from "./client.js";
import { buildAuthUrl, challengeFor, DRIVE_SCOPE, randomToken, readAuthCode } from "./oauth-request.js";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";

async function loadClient() {
  const client = await readClient();

  if (!client) throw new Error("Add your Google client under Advanced in the settings.");

  return client;
}

// Google's terms ask that nothing of the user's is kept once access is taken back. Colours and settings stay.
const ACCOUNT_DATA = ["lists", "tasks", "sync", "lastMove", "firstDays", "moveError", "pendingChecks", "carriedMarks"];

// Run again after every job that saves, because one already under way can write the data back.
export async function forgetIfRevoked() {
  const { isRevoked } = await chrome.storage.local.get("isRevoked");

  if (isRevoked) await chrome.storage.local.remove(ACCOUNT_DATA);
}

// A refusal of an older sign-in must not wipe a newer one.
async function markRevoked(refused) {
  const { refreshToken } = await chrome.storage.local.get("refreshToken");

  if (refreshToken !== refused) return;
  await chrome.storage.local.set({ isRevoked: true, isAccessRemoved: true });
  await chrome.storage.local.remove("refreshToken");
  // It can name tasks of the account that was taken away.
  await chrome.storage.session.remove("lastChange");
  await forgetIfRevoked();
}

function signedOut(message) {
  return Object.assign(new Error(message), { isSignedOut: true });
}

async function requestToken(fields) {
  const { clientId, clientSecret, tokenUrl } = await loadClient();
  // The sign-in server adds the id and secret itself.
  const body = new URLSearchParams(tokenUrl ? fields : { client_id: clientId, client_secret: clientSecret, ...fields });
  const response = await fetch(tokenUrl ?? TOKEN_URL, { method: "POST", body });
  // An overloaded server answers with a web page rather than JSON.
  const data = await response.json().catch(() => ({ error: `the server answered ${response.status}` }));

  // A refused sign-in code is only a failed attempt; a refused renewal means access is gone.
  const isRevoked = data.error === "invalid_grant" && fields.grant_type === "refresh_token";

  if (isRevoked) await markRevoked(fields.refresh_token);
  if (!response.ok) {
    const message = `Google sign-in failed: ${data.error_description ?? data.error}`;

    throw isRevoked ? signedOut(message) : new Error(message);
  }

  await chrome.storage.session.set({
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  });

  return data;
}

// Resolves to whether Drive was allowed too, as Google lets each permission be unticked.
export async function connect({ withDrive = false } = {}) {
  const client = await loadClient();
  const { clientId } = client;
  const { redirect, state } = signInRoute(client, randomToken());
  const verifier = randomToken();
  const url = buildAuthUrl({ clientId, redirectUri: redirect, challenge: await challengeFor(verifier), state, withDrive });
  const answer = await chrome.identity.launchWebAuthFlow({ url, interactive: true });

  const data = await requestToken({
    grant_type: "authorization_code",
    code: readAuthCode(answer, state),
    code_verifier: verifier,
    redirect_uri: redirect,
  });

  await chrome.storage.local.remove("moveError");
  await chrome.storage.session.remove(["preview", "lastChange"]);

  const { refreshToken: earlier } = await chrome.storage.local.get("refreshToken");

  // Only signed-out people sign in beside the terms line; the others still get the note.
  await chrome.storage.local.set({ refreshToken: data.refresh_token, isRevoked: false, isAccessRemoved: false, ...(!earlier && { seenTerms: TERMS }) });

  return (data.scope ?? "").split(" ").includes(DRIVE_SCOPE);
}

export async function getAccessToken() {
  const cached = await chrome.storage.session.get(["accessToken", "expiresAt"]);

  if (cached.expiresAt > Date.now()) return cached.accessToken;

  const { refreshToken } = await chrome.storage.local.get("refreshToken");

  if (!refreshToken) throw signedOut("Not connected to Google Tasks.");

  const data = await requestToken({ grant_type: "refresh_token", refresh_token: refreshToken });

  return data.access_token;
}

export async function disconnect() {
  const { refreshToken } = await chrome.storage.local.get("refreshToken");

  if (!refreshToken) return;
  const revoked = await fetch(REVOKE_URL, { method: "POST", body: new URLSearchParams({ token: refreshToken }) })
    // Google answers 400 for a sign-in it has already forgotten.
    .then((response) => response.ok || response.status === 400, () => false);

  await chrome.storage.local.set({ isRevoked: true, isAccessRemoved: false });
  await chrome.storage.local.remove("refreshToken");
  await chrome.storage.session.remove(["accessToken", "expiresAt", "preview", "lastChange"]);
  await forgetIfRevoked();

  if (!revoked) throw new Error("Disconnected here, but Google could not be reached. Remove PowerTasks at myaccount.google.com/connections.");
}

// Signing in to another account leaves the last one's moves meaningless.
export async function forgetMovesOfAnotherAccount(before) {
  const { lists = [] } = await chrome.storage.local.get("lists");

  if (before.length && !lists.some(({ id }) => before.some((old) => old.id === id))) {
    await chrome.storage.local.remove(["lastMove", "pendingChecks", "autoDay", "firstDays", "carriedMarks"]);
  }
}
