// PowerTasks' sign-in server: adds the app's Google secret to a token request and passes the answer back.
// It stores nothing and logs nothing.
import { HOME_PAGE, PRIVACY_PAGE, TERMS_PAGE } from "./legal.js";

const PAGES = { "/": HOME_PAGE, "/privacy": PRIVACY_PAGE, "/terms": TERMS_PAGE };

const GOOGLE = "https://oauth2.googleapis.com/token";
const FIELDS = {
  authorization_code: ["code", "code_verifier", "redirect_uri"],
  refresh_token: ["refresh_token"],
};

function refuse(status, error) {
  return Response.json({ error: "invalid_request", error_description: error }, { status });
}

// Only the fields a grant needs go on to Google, and only for this extension's addresses.
function checkedFields(form, allowed) {
  const grant = form.get("grant_type");
  const names = Object.hasOwn(FIELDS, grant) ? FIELDS[grant] : null;

  if (!names || !names.every((name) => form.get(name))) return null;
  if (grant === "authorization_code" && !allowed.includes(form.get("redirect_uri"))) return null;

  return Object.fromEntries([["grant_type", grant], ...names.map((name) => [name, form.get(name)])]);
}

async function exchange(request, env) {
  const form = new URLSearchParams(await request.text());
  const fields = checkedFields(form, (env.ALLOWED_REDIRECTS ?? "").split(",").map((entry) => entry.trim()));

  if (!fields) return refuse(400, "That is not a PowerTasks sign-in request.");

  const body = new URLSearchParams({ ...fields, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET });
  const answer = await fetch(GOOGLE, { method: "POST", body });

  return new Response(answer.body, {
    status: answer.status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname === "/token") return request.method === "POST" ? exchange(request, env) : refuse(405, "Use POST.");
    if (Object.hasOwn(PAGES, pathname)) {
      return new Response(PAGES[pathname], { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }

    return new Response("Not found", { status: 404 });
  },
};
