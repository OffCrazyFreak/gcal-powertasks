const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TASKS_SCOPE = "https://www.googleapis.com/auth/tasks";
export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.appdata";

export function base64Url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function randomToken() {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function challengeFor(verifier) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));

  return base64Url(new Uint8Array(digest));
}

// Drive is only asked for by those who switch settings sync on.
export function buildAuthUrl({ clientId, redirectUri, challenge, state, withDrive = false }) {
  const url = new URL(AUTH_URL);

  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: withDrive ? `${TASKS_SCOPE} ${DRIVE_SCOPE}` : TASKS_SCOPE,
    access_type: "offline",
    prompt: "consent",
    code_challenge: challenge,
    code_challenge_method: "S256",
    state,
  });

  return url.toString();
}

export function readAuthCode(responseUrl, state) {
  const params = new URL(responseUrl).searchParams;

  // A different state means the answer does not belong to the request we made.
  if (params.get("state") !== state) throw new Error("Sign-in answer did not match the request.");
  if (params.get("error")) throw new Error(`Google refused sign-in: ${params.get("error")}`);

  return params.get("code");
}
